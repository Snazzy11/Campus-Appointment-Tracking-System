"""
Gets class schedule from data/test_schedule.pdf and writes it to data/schedule_info.json,
which `make seed-schedule` loads. The parsing lives in cats.events.schedule_import, which
the upload endpoint (POST /api/events/import) also uses.
"""

import json
from pathlib import Path

from cats.events.schedule_import import parse_schedule_pdf

DAY_NAMES = {
    "MO": "Monday",
    "TU": "Tuesday",
    "WE": "Wednesday",
    "TH": "Thursday",
    "FR": "Friday",
    "SA": "Saturday",
    "SU": "Sunday",
}


def main() -> None:
    print("Reading schedule pdf...")
    classes = parse_schedule_pdf(Path("data/test_schedule.pdf").read_bytes())

    items = [
        {
            "days_of_week": [DAY_NAMES[day] for day in course.days],
            "start_time": course.start_time.isoformat(),
            "length": course.duration_min,
            "tag": "class",
            "location": course.location,
            "description": "",
            "title": course.title,
            "with_who": course.instructor,
            "is_repeating": True,
        }
        for course in classes
        if course.start_time is not None  # skips online asynchronous classes
    ]

    with open("data/schedule_info.json", "w") as fp:
        fp.write(json.dumps(items, indent=4))

    print("Finished getting class schedule info")


if __name__ == "__main__":
    main()
