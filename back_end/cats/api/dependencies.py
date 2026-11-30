from typing import Annotated

from fastapi import Depends
from sqlalchemy.orm import Session

from cats.database.database import get_db
from cats.database.models.user.user import User
from cats.users.service import get_default_user

db_session = Annotated[Session, Depends(get_db)]


def get_current_user(db: db_session) -> User:
    """The user making the request. Until there is a login, always the default user."""
    return get_default_user(db)


current_user = Annotated[User, Depends(get_current_user)]
