from fastapi import APIRouter, HTTPException
from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert

from cats.api.dependencies import current_user, db_session
from cats.api.routers.locations.locations import LocationOut
from cats.database.models.location import Location
from cats.database.models.saved_location import SavedLocation

router = APIRouter(tags=["SavedLocations"])


@router.get("/locations/saved", response_model=list[LocationOut])
def list_saved_locations(db: db_session, user: current_user):
    rows = db.execute(
        select(
            Location.id,
            Location.name,
            func.ST_X(Location.position).label("longitude"),
            func.ST_Y(Location.position).label("latitude"),
        )
        .join(SavedLocation, SavedLocation.location_id == Location.id)
        .where(SavedLocation.user_id == user.id)
        .order_by(Location.name)
    )
    return [LocationOut.model_validate(row, from_attributes=True) for row in rows]


# PUT and DELETE are safe to repeat: saving twice or unsaving something not saved is a no-op.
@router.put("/locations/saved/{location_id}", status_code=204)
def save_location(db: db_session, user: current_user, location_id: int):
    if db.get(Location, location_id) is None:
        raise HTTPException(status_code=404, detail="location not found")
    db.execute(
        insert(SavedLocation)
        .values(user_id=user.id, location_id=location_id)
        .on_conflict_do_nothing()
    )
    db.commit()


@router.delete("/locations/saved/{location_id}", status_code=204)
def unsave_location(db: db_session, user: current_user, location_id: int):
    db.execute(
        delete(SavedLocation).where(
            SavedLocation.user_id == user.id, SavedLocation.location_id == location_id
        )
    )
    db.commit()
