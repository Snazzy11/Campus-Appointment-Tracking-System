from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import JSONB

from cats.api.dependencies import db_session
from cats.database.models.location import Location

router = APIRouter(tags=["Locations"])


class Outline(BaseModel):
    """A GeoJSON MultiPolygon: polygons -> rings (first is the outside) -> [lon, lat]."""

    type: Literal["MultiPolygon"]
    coordinates: list[list[list[list[float]]]]


class LocationOut(BaseModel):
    id: int
    name: str
    longitude: float
    latitude: float
    outline: Outline | None


# Shared with saved_locations.py so both endpoints return the same shape.
LOCATION_COLUMNS = (
    Location.id,
    Location.name,
    func.ST_X(Location.position).label("longitude"),
    func.ST_Y(Location.position).label("latitude"),
    # 6 decimal places is about 10 cm, plenty for a building outline.
    func.ST_AsGeoJSON(Location.outline, 6).cast(JSONB).label("outline"),
)


@router.get("/locations", response_model=list[LocationOut])
def list_locations(db: db_session):
    rows = db.execute(select(*LOCATION_COLUMNS).order_by(Location.name))
    return [LocationOut.model_validate(row, from_attributes=True) for row in rows]
