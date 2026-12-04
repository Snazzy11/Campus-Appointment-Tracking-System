from fastapi import APIRouter
from sqlalchemy import func, select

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
