"""Turn a CMU "Course Schedule" PDF (from Course Search and Registration) into events.

The PDF has one table with a row per class:
    Section | Course | Title | Credits | Days | Time | Dates | Location | Delivery | Instructor
Classes without days or a time (online asynchronous) are counted but not added.
"""

import datetime as dt
import io
from dataclasses import dataclass
from zoneinfo import ZoneInfo

import pdfplumber
from pdfplumber.utils.exceptions import PdfminerException
from sqlalchemy import select
from sqlalchemy.orm import Session

from cats.database.models.event import EventSeries, EventType
from cats.events.recurrence import Weekday, build_rrule
from cats.events.service import create_series

CAMPUS_TIMEZONE = "America/Detroit"

HEADER = [
    "Section",
    "Course",
    "Title",
    "Credits",
    "Days",
    "Time",
    "Dates",
    "Location",
    "Delivery",
    "Instructor",
]

DAY_CODES: dict[str, Weekday] = {
    "M": "MO",
    "Tu": "TU",
    "W": "WE",
    "Th": "TH",
    "F": "FR",
    "Sa": "SA",
    "Su": "SU",
}


class ScheduleImportError(ValueError):
    """The file isn't a course schedule we can read. The message is shown to the user."""


@dataclass(frozen=True)
class ScheduledClass:
    section: int | None
    course_code: str
    title: str
    days: list[Weekday]  # empty for online asynchronous classes
    start_time: dt.time | None
    duration_min: int | None
    first_date: dt.date
    last_date: dt.date
    location: str
    delivery: str
    instructor: str  # "First Last"

    @property
    def has_meetings(self) -> bool:
        return bool(self.days) and self.start_time is not None


@dataclass(frozen=True)
class ImportResult:
    added: list[str]  # titles
    already_added: list[str]
    no_meeting_times: list[str]


def parse_schedule_pdf(data: bytes) -> list[ScheduledClass]:
    try:
        with pdfplumber.open(io.BytesIO(data)) as pdf:
            tables = [table for page in pdf.pages for table in page.extract_tables()]
    except PdfminerException as error:
        raise ScheduleImportError("That file isn't a readable PDF.") from error

    classes: list[ScheduledClass] = []
    found_header = False
    for table in tables:
        if not table or _clean_row(table[0]) != HEADER:
            continue
        found_header = True
        for row in table[1:]:
            try:
                classes.append(_parse_row(_clean_row(row)))
            except (ValueError, KeyError) as error:
                raise ScheduleImportError(
                    f"Couldn't read the row for {' '.join(_clean_row(row)[1:3])!r}."
                ) from error

    if not found_header:
        raise ScheduleImportError(
            "No course schedule table found. Upload the PDF from Course Search and "
            "Registration > Course Schedule."
        )
    return classes


def _clean_row(row: list[str | None]) -> list[str]:
    # Cells wrap onto several lines in narrow columns; join them back up.
    return [" ".join((cell or "").split()) for cell in row]


def _parse_row(row: list[str]) -> ScheduledClass:
    section, course, title, _credits, days, times, dates, location, delivery, who = row

    start_time = duration_min = None
    if times:
        start_text, end_text = times.split("-")
        start = dt.datetime.strptime(start_text.strip(), "%I:%M %p")
        end = dt.datetime.strptime(end_text.strip(), "%I:%M %p")
        start_time = start.time()
        duration_min = int((end - start).total_seconds() // 60)

    first_text, last_text = dates.split("-")
    last, _, first = who.partition(",")

    return ScheduledClass(
        section=int(section) if section.isdigit() else None,
        course_code=course,
        title=title,
        days=[DAY_CODES[day] for day in days.split()],
        start_time=start_time,
        duration_min=duration_min,
        first_date=_parse_date(first_text),
        last_date=_parse_date(last_text),
        location=location,
        delivery=delivery,
        instructor=f"{first.strip()} {last.strip()}" if first else who,
    )


def _parse_date(text: str) -> dt.date:
    return dt.datetime.strptime(text.strip(), "%m/%d/%y").date()


def import_classes(
    session: Session,
    owner_id: int,
    classes: list[ScheduledClass],
    *,
    now: dt.datetime | None = None,
) -> ImportResult:
    """Add each class as a weekly event series. Doesn't commit.

    A class is skipped if the owner already has an event with the same title and start
    time, so uploading the same schedule twice is safe.
    """
    result = ImportResult(added=[], already_added=[], no_meeting_times=[])
    tz = ZoneInfo(CAMPUS_TIMEZONE)

    for course in classes:
        if not course.has_meetings:
            result.no_meeting_times.append(course.title)
            continue
        assert course.start_time is not None and course.duration_min is not None

        exists = session.scalar(
            select(EventSeries.id).where(
                EventSeries.owner_id == owner_id,
                EventSeries.title == course.title,
                EventSeries.start_time == course.start_time,
            )
        )
        if exists is not None:
            result.already_added.append(course.title)
            continue

        last_moment = dt.datetime.combine(course.last_date, dt.time.max, tzinfo=tz)
        create_series(
            session,
            event_type=EventType.CLASS.value,
            title=course.title,
            owner_id=owner_id,
            timezone=CAMPUS_TIMEZONE,
            start_date=_first_meeting(course),
            start_time=course.start_time,
            duration_min=course.duration_min,
            location=course.location or None,
            details={
                "course_code": course.course_code,
                "section": course.section,
                "instructor_name": course.instructor,
                "delivery": course.delivery,
            },
            rrule=build_rrule(freq="WEEKLY", by_weekday=course.days, until=last_moment),
            now=now,
        )
        result.added.append(course.title)

    return result


def _first_meeting(course: ScheduledClass) -> dt.date:
    """The first date on or after the class's start date that it meets on."""
    weekdays = list(DAY_CODES.values())  # Monday first, like date.weekday()
    wanted = {weekdays.index(day) for day in course.days}
    date = course.first_date
    while date.weekday() not in wanted:
        date += dt.timedelta(days=1)
    return date
