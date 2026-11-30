"""The default user: who the app runs as until there is a login.

Its email and name come from DEFAULT_USER_* in .env (see .env.example).
"""

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from cats.database.models.user.user import User
from cats.settings import settings


def get_default_user(session: Session) -> User:
    """The user from DEFAULT_USER_EMAIL, created (and committed) the first time it's needed."""
    user = session.scalar(select(User).where(User.email == settings.default_user_email))
    if user is not None:
        return user

    user = User(
        email=settings.default_user_email,
        first_name=settings.default_user_first_name,
        last_name=settings.default_user_last_name,
    )
    session.add(user)
    try:
        session.commit()
    except IntegrityError:
        # Another request created it at the same moment; use that one.
        session.rollback()
        return session.scalars(
            select(User).where(User.email == settings.default_user_email)
        ).one()
    return user
