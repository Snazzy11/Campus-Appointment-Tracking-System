from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Every field is documented in docs/ENVIRONMENT.md; keep it in sync.
    # Real environment variables (e.g. from docker-compose.yml) take precedence over .env
    model_config = SettingsConfigDict(env_file=".env")

    database_url: str

    # See cats/users/service.py. Defaults let alembic and CI run without these in .env.
    default_user_email: str = "test.user@cmich.edu"
    default_user_first_name: str = "Test"
    default_user_last_name: str = "User"


settings = Settings()  # pyright: ignore[reportCallIssue]  # fields come from the environment
