"""Tests for the /api/locations/saved endpoints, run against a real Postgres."""

import pytest
from cats.api.dependencies import get_current_user
from cats.api.main import app
from cats.database.database import get_db
from cats.database.models import Location, User
from fastapi.testclient import TestClient


@pytest.fixture
def client(session, owner_id):
    app.dependency_overrides[get_db] = lambda: session
    app.dependency_overrides[get_current_user] = lambda: session.get(User, owner_id)
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.pop(get_db, None)
        app.dependency_overrides.pop(get_current_user, None)


@pytest.fixture
def buildings(session):
    """Three buildings, so a missing join would show up as extra rows."""
    rows = [
        Location(name=name, position=f"SRID=4326;POINT({lon} 43.59)")
        for name, lon in [("Pearce Hall", -84.77), ("Library", -84.78), ("Union", -84.76)]
    ]
    session.add_all(rows)
    session.flush()
    return {row.name: row.id for row in rows}


def saved_names(client):
    response = client.get("/api/locations/saved")
    assert response.status_code == 200
    return [place["name"] for place in response.json()]


def test_nothing_saved_returns_empty_list(client, buildings):
    assert saved_names(client) == []


def test_save_returns_only_saved_buildings_once(client, buildings):
    assert client.put(f"/api/locations/saved/{buildings['Union']}").status_code == 204
    assert client.put(f"/api/locations/saved/{buildings['Library']}").status_code == 204
    # Saving again is a no-op, not an error or a duplicate.
    assert client.put(f"/api/locations/saved/{buildings['Library']}").status_code == 204

    assert saved_names(client) == ["Library", "Union"]


def test_saved_building_includes_coordinates(client, buildings):
    client.put(f"/api/locations/saved/{buildings['Pearce Hall']}")

    [place] = client.get("/api/locations/saved").json()
    assert place["longitude"] == pytest.approx(-84.77)
    assert place["latitude"] == pytest.approx(43.59)


def test_unsave_removes_building_and_repeating_is_harmless(client, buildings):
    client.put(f"/api/locations/saved/{buildings['Library']}")
    client.put(f"/api/locations/saved/{buildings['Union']}")

    assert client.delete(f"/api/locations/saved/{buildings['Library']}").status_code == 204
    assert client.delete(f"/api/locations/saved/{buildings['Library']}").status_code == 204

    assert saved_names(client) == ["Union"]


def test_save_unknown_building_is_404(client, buildings):
    assert client.put("/api/locations/saved/999999").status_code == 404
    assert saved_names(client) == []


def test_users_only_see_their_own_saved_places(client, session, buildings):
    client.put(f"/api/locations/saved/{buildings['Library']}")

    other = User(email="other@example.com", first_name="Other", last_name="Student")
    session.add(other)
    session.flush()
    app.dependency_overrides[get_current_user] = lambda: other

    assert saved_names(client) == []
