from datetime import datetime, timedelta
from typing import Any

from pydantic import BaseModel

# Keeps one request from asking for years of events at once.
MAX_RANGE = timedelta(days=366)


class EventOut(BaseModel):
    """One instance of an event"""

    occurrence_id: int
    series_id: int  # the series it belongs to; needed to get other related events
    event_type: str
    title: str
    location: str | None
    start_at: datetime  # always includes a UTC offset
    end_at: datetime
    status: str  # "scheduled", "cancelled", etc.
    is_recurring: bool
    details: dict[str, Any]  # type-specific fields, e.g. a class's course_code
