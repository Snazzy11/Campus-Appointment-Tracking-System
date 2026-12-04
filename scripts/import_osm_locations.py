"""Import named campus buildings from an OpenStreetMap export into the locations table.

Usage (from the repo root, after `make db-migrate` has created the tables):
    uv run python scripts/import_osm_locations.py [path/to/export.osm]
"""

import sys
from pathlib import Path

import osmnx as ox
from cats.database.database import SessionLocal
from cats.database.models.location import GEO_SRID, Location
from geoalchemy2 import Geography, WKTElement
from geoalchemy2.shape import from_shape
from shapely.geometry import MultiPolygon, Polygon
from shapely.geometry.base import BaseGeometry
from sqlalchemy import cast, func, select
from sqlalchemy.orm import Session, aliased

DEFAULT_OSM_FILE = Path(__file__).resolve().parents[1] / "data" / "greater_cmu_area.osm"


def as_multipolygon(geometry: BaseGeometry) -> MultiPolygon | None:
    """The building's outline as a MultiPolygon, or None for buildings mapped as a single point."""
    if isinstance(geometry, Polygon):
        return MultiPolygon([geometry])
    if isinstance(geometry, MultiPolygon):
        return geometry
    return None


def load_campus_buildings(
    osm_file: Path,
) -> list[tuple[str, float, float, MultiPolygon | None]]:
    """Return (name, longitude, latitude, outline) for each named building on campus."""
    buildings = ox.features_from_xml(osm_file, tags={"building": True})
    buildings = buildings[buildings["name"].notna()]

    campus = ox.features_from_xml(osm_file, tags={"amenity": "university"})
    campus_area = campus.geometry.union_all()

    # Centroids are only accurate in a projected (meters) CRS, so project, take the centroid,
    # then convert back to lat/lon (EPSG:4326) to match the Location.position SRID.
    projected = ox.projection.project_gdf(buildings)
    centroids = projected.geometry.centroid.to_crs(epsg=4326)

    on_campus = centroids[centroids.within(campus_area)]
    names = buildings.loc[on_campus.index, "name"]
    outlines = buildings.loc[on_campus.index].geometry.map(as_multipolygon)
    return [
        (name, point.x, point.y, outline)
        for name, point, outline in zip(names, on_campus, outlines)
    ]


def main() -> None:
    osm_file = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_OSM_FILE
    buildings = load_campus_buildings(osm_file)
    print(f"Found {len(buildings)} named buildings on campus in {osm_file.name}")

    with SessionLocal() as session:
        # Existing rows are updated in place, never re-created: saved places point at their IDs.
        existing = {
            location.name: location for location in session.scalars(select(Location))
        }
        added = outlined = 0
        for name, lon, lat, outline in buildings:
            outline_value = from_shape(outline, srid=GEO_SRID) if outline else None
            location = existing.get(name)
            if location is None:
                location = Location(
                    name=name,
                    position=WKTElement(f"POINT({lon} {lat})", srid=GEO_SRID),
                    outline=outline_value,
                )
                session.add(location)
                existing[name] = location
                added += 1
            # Some buildings share a name (e.g. the Northwest Apartments); keep the first outline.
            elif location.outline is None and outline_value is not None:
                location.outline = outline_value
                outlined += 1
        session.commit()
        print(
            f"Added {added} new locations, added outlines to {outlined} existing ones "
            f"({len(existing)} total)"
        )

        print_nearest(session, "CMU Park Library")


def print_nearest(session: Session, origin_name: str, limit: int = 5) -> None:
    """Sanity check: print the buildings closest to origin_name."""
    origin = aliased(Location)
    distance = func.ST_Distance(
        cast(Location.position, Geography), cast(origin.position, Geography)
    )
    rows = session.execute(
        select(Location.name, distance)
        .join(origin, origin.name == origin_name)
        .where(Location.id != origin.id)
        .order_by(distance)
        .limit(limit)
    )

    print(f"\nClosest to {origin_name}:")
    for name, meters in rows:
        print(f"  {name}: {meters:.0f} m")


if __name__ == "__main__":
    main()
