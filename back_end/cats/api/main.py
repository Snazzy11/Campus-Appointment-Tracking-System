from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from cats.api.routers.health.health import router as health_router
from cats.api.routers.locations.locations import router as locations_router
from cats.api.routers.locations.saved_locations import router as saved_location_router
from cats.api.routers.rso.rso import router as rso_router
from cats.api.routers.schedule.schedule import router as schedule_router

app = FastAPI(
    title="Campus Appointment and Tracking System",
    version="0.2.1",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        # both of the front end ports need to be allowed
        "http://localhost:8081",
        "http://127.0.0.1:8081",
    ],
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Content-Type"],
)

api = APIRouter(prefix="/api")
api.include_router(health_router)
# api.include_router(messaging_router)  # excluded until it becomes used
api.include_router(locations_router)
api.include_router(saved_location_router)
api.include_router(rso_router)
api.include_router(schedule_router)
app.include_router(api)
