from sqlalchemy import ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from cats.database.database import Base


class SavedLocation(Base):
    __tablename__ = "saved_locations"

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    location_id: Mapped[int] = mapped_column(
        ForeignKey("locations.id", ondelete="CASCADE"), primary_key=True
    )
