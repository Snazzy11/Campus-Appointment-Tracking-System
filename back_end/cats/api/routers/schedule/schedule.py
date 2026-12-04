"""Calendar events, one per occurrence with its series' fields merged in."""

from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, UploadFile
from pydantic import AwareDatetime

from cats.api.dependencies import current_user, db_session
from cats.events.schedule_import import (
    ScheduleImportError,
    import_classes,
    parse_schedule_pdf,
)
from cats.events.service import calendar_entries, calendar_entry
from cats.schemas.events import MAX_RANGE, EventOut, ScheduleImportOut

router = APIRouter(tags=["Schedule"])

MAX_UPLOAD_BYTES = 5 * 1024 * 1024


@router.get("/events", response_model=list[EventOut])
def list_events(
    db: db_session,
    user: current_user,
    start: Annotated[AwareDatetime, Query(description="Range start, with an offset")],
    end: Annotated[AwareDatetime, Query(description="Range end (exclusive)")],
):
    """The current user's events that start between `start` and `end`, minus cancelled ones.

    Sorted by start time.
    """
    if end <= start:
        raise HTTPException(status_code=422, detail="end must be after start")
    if end - start > MAX_RANGE:
        raise HTTPException(
            status_code=422, detail=f"range can be at most {MAX_RANGE.days} days"
        )
    return calendar_entries(db, user.id, start, end)


@router.get("/events/{occurrence_id}", response_model=EventOut)
def get_event(db: db_session, occurrence_id: int):
    """One meeting by its occurrence id. Cancelled meetings are returned too."""
    # TODO: once there is a login, only return events the current user owns (404 otherwise).
    # Right now any occurrence id can be read.
    entry = calendar_entry(db, occurrence_id)
    if entry is None:
        raise HTTPException(status_code=404, detail="event not found")
    return entry


@router.post("/events/import", response_model=ScheduleImportOut)
def import_schedule(db: db_session, user: current_user, file: UploadFile):
    """Add the classes from a Course Schedule PDF as weekly events.

    Classes already on the user's calendar are skipped, so uploading again is safe.
    """
    data = file.file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="The file must be under 5 MB.")
    try:
        classes = parse_schedule_pdf(data)
    except ScheduleImportError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    result = import_classes(db, user.id, classes)
    db.commit()
    return result
