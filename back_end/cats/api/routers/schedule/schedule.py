"""Calendar events, one per occurrence with its series' fields merged in."""

from typing import Annotated

from fastapi import APIRouter, HTTPException, Query
from pydantic import AwareDatetime

from cats.api.dependencies import current_user, db_session
from cats.events.service import calendar_entries, calendar_entry
from cats.schemas.events import MAX_RANGE, EventOut

router = APIRouter(tags=["Schedule"])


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
