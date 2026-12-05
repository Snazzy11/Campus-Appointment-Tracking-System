"""Tests for reading Course Schedule PDFs (data/test_schedule*.pdf) into events."""

import datetime as dt
from pathlib import Path

import pytest
from cats.api.dependencies import get_current_user
from cats.api.main import app
from cats.database.database import get_db
from cats.database.models import User
from cats.events import service
from cats.events.schedule_import import (
    ScheduleImportError,
    import_classes,
    parse_schedule_pdf,
)
from fastapi.testclient import TestClient

DATA = Path(__file__).parents[3] / "data"
NOW = dt.datetime(2026, 8, 1, tzinfo=dt.UTC)


def parse(name):
    return parse_schedule_pdf((DATA / name).read_bytes())


def test_parses_every_class():
    classes = parse("test_schedule.pdf")

    assert [c.course_code for c in classes] == [
        "CPS 410",
        "HST 323WI",
        "ITC 320",
        "MCA 223",
    ]
    senior_design = classes[0]
    assert senior_design.section == 22475064
    assert senior_design.title == "Senior Design I"
    assert senior_design.days == ["MO", "WE", "FR"]
    assert senior_design.start_time == dt.time(10, 0)
    assert senior_design.duration_min == 50
    assert senior_design.first_date == dt.date(2026, 8, 31)
    assert senior_design.last_date == dt.date(2026, 12, 18)
    assert senior_design.location == "Pearce Hall 137"
    assert senior_design.instructor == "Patrick Kinnicutt"


def test_parses_wrapped_cells_and_online_classes():
    classes = parse("test_schedule_1.pdf")

    band = next(c for c in classes if c.title == "Band")
    assert band.course_code == "MUS 186M"
    assert band.days == ["MO", "TU", "WE", "TH", "FR"]
    assert band.start_time == dt.time(16, 0)
    assert band.duration_min == 80
    assert band.location == "Music Building 156"

    online = [c.title for c in classes if not c.has_meetings]
    assert online == [
        "Inequality in the Ancient World",
        "Cloud Application Development",
        "Cloud Service Orchestration",
    ]


@pytest.mark.parametrize("data", [b"", b"not a pdf", b"%PDF-1.4 broken"])
def test_rejects_files_that_are_not_pdfs(data):
    with pytest.raises(ScheduleImportError):
        parse_schedule_pdf(data)


def test_import_adds_weekly_series_until_the_last_day(session, owner_id):
    classes = parse("test_schedule.pdf")

    result = import_classes(session, owner_id, classes, now=NOW)

    assert result.added == [c.title for c in classes]
    entries = service.calendar_entries(
        session,
        owner_id,
        dt.datetime(2026, 8, 1, tzinfo=dt.UTC),
        dt.datetime(2027, 1, 1, tzinfo=dt.UTC),
    )
    senior_design = [e for e in entries if e.title == "Senior Design I"]
    # Mon/Wed/Fri from Mon 8/31 to Fri 12/18: 16 weeks
    assert len(senior_design) == 48
    assert senior_design[0].start_at == dt.datetime(2026, 8, 31, 14, tzinfo=dt.UTC)
    assert senior_design[-1].start_at.date() == dt.date(2026, 12, 18)
    assert senior_design[0].details == {
        "course_code": "CPS 410",
        "section": 22475064,
        "instructor_name": "Patrick Kinnicutt",
        "delivery": "Face to Face",
    }
    # ITC 320 starts Tue 9/1, not Mon 8/31
    itc = next(e for e in entries if e.title.startswith("Web App"))
    assert itc.start_at.date() == dt.date(2026, 9, 1)


def test_import_twice_skips_classes_already_added(session, owner_id):
    classes = parse("test_schedule_1.pdf")
    import_classes(session, owner_id, classes, now=NOW)

    result = import_classes(session, owner_id, classes, now=NOW)

    assert result.added == []
    assert result.already_added == ["Senior Design I", "Band"]
    assert len(result.no_meeting_times) == 3


@pytest.fixture
def client(session, owner_id):
    app.dependency_overrides[get_db] = lambda: session
    app.dependency_overrides[get_current_user] = lambda: session.get(User, owner_id)
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.pop(get_db, None)
        app.dependency_overrides.pop(get_current_user, None)


def test_upload_endpoint(client):
    with open(DATA / "test_schedule_1.pdf", "rb") as file:
        response = client.post(
            "/api/events/import",
            files={"file": ("schedule.pdf", file, "application/pdf")},
        )

    assert response.status_code == 200
    assert response.json() == {
        "added": ["Senior Design I", "Band"],
        "already_added": [],
        "no_meeting_times": [
            "Inequality in the Ancient World",
            "Cloud Application Development",
            "Cloud Service Orchestration",
        ],
    }


def test_upload_endpoint_rejects_other_files(client):
    response = client.post(
        "/api/events/import",
        files={"file": ("notes.txt", b"hello", "text/plain")},
    )

    assert response.status_code == 422
    assert "PDF" in response.json()["detail"]
