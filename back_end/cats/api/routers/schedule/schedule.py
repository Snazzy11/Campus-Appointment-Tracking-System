"""Calendar / Schedule events API

An event is stored as two pieces
    EventSeries: Data a rrule
    EventOccurrence: One per event
The frontend doesn't want both, so endpoints will return unified occurrences
"""

from typing import Annotated, Any

from fastapi import APIRouter, HTTPException, Query
from pydantic import AwareDatetime

from cats.api.dependencies import db_session
from cats.events.service import calendar_entries, calendar_entry
from cats.schemas.events import MAX_RANGE, EventOut

router = APIRouter(tags=["Schedule"])


@router.get("/events", response_model=list[EventOut])
def list_events(
    db: db_session,
    # TODO: get user from authentication
    owner_id: int,
    start: Annotated[AwareDatetime, Query(description="Range start, with an offset")],
    end: Annotated[AwareDatetime, Query(description="Range end (exclusive)")],
):
    """A user's events that start between `start` and `end`, minus cancelled ones."""
    if end <= start:
        raise HTTPException(status_code=422, detail="end must be after start")
    if end - start > MAX_RANGE:
        raise HTTPException(status_code=422, detail="range can be at most 366 days")
    entries = calendar_entries(db, owner_id, start, end)
    return [EventOut.model_validate(entry, from_attributes=True) for entry in entries]


@router.get("/events/{occurrence_id}", response_model=EventOut)
def get_event(db: db_session, occurrence_id: int):
    """One meeting by its occurrence id. Cancelled meetings are returned too."""
    entry = calendar_entry(db, occurrence_id)
    if entry is None:
        raise HTTPException(status_code=404, detail="event not found")
    return EventOut.model_validate(entry, from_attributes=True)
