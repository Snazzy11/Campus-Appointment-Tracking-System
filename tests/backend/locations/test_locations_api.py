"""Tests for GET /api/locations, run against a real Postgres."""

import pytest
from cats.api.main import app
from cats.database.database import get_db
from cats.database.models import Location
from fastapi.testclient import TestClient

SQUARE = [
    [-84.78, 43.59],
    [-84.77, 43.59],
    [-84.77, 43.6],
    [-84.78, 43.6],
    [-84.78, 43.59],
]


@pytest.fixture
def client(session):
    app.dependency_overrides[get_db] = lambda: session
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.pop(get_db, None)


def test_locations_include_outline_as_geojson(client, session):
    ring = ", ".join(f"{lon} {lat}" for lon, lat in SQUARE)
    session.add_all(
        [
            Location(
                name="Outlined Hall",
                position="SRID=4326;POINT(-84.775 43.595)",
                outline=f"SRID=4326;MULTIPOLYGON((({ring})))",
            ),
            Location(name="Point Only", position="SRID=4326;POINT(-84.76 43.58)"),
        ]
    )
    session.flush()

    response = client.get("/api/locations")

    assert response.status_code == 200
    outlined, point_only = response.json()
    assert outlined["name"] == "Outlined Hall"
    assert outlined["outline"] == {"type": "MultiPolygon", "coordinates": [[SQUARE]]}
    assert outlined["latitude"] == pytest.approx(43.595)
    assert point_only["outline"] is None
