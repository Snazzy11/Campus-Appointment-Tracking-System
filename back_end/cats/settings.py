from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Real environment variables (e.g. from docker-compose.yml) take precedence over .env
    model_config = SettingsConfigDict(env_file=".env")

    database_url: str

    # The user everything runs as until there is a login (see cats/users/service.py).
    # `make seed-schedule` gives this user the sample schedule.
    default_user_email: str
    default_user_first_name: str
    default_user_last_name: str


settings = Settings()  # pyright: ignore[reportCallIssue]  # fields come from the environment
