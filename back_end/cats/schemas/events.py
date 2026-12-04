from datetime import datetime, timedelta
from typing import Any

from pydantic import BaseModel

MAX_RANGE = timedelta(days=366)


class EventOut(BaseModel):
    """One occurrence of an event, merged with its series."""

    occurrence_id: int
    series_id: int
    event_type: str
    title: str
    location: str | None
    start_at: datetime
    end_at: datetime
    status: str
    is_recurring: bool
    details: dict[str, Any]  # see cats.events.details


class ScheduleImportOut(BaseModel):
    """Titles of the classes in an uploaded schedule, by what happened to them."""

    added: list[str]
    already_added: list[str]
    no_meeting_times: list[str]  # online asynchronous classes
