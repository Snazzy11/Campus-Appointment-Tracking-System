"""Settings every backend test needs, so the tests don't depend on your .env (CI has none)."""

import os

os.environ.setdefault("DEFAULT_USER_EMAIL", "default.user@example.com")
os.environ.setdefault("DEFAULT_USER_FIRST_NAME", "Default")
os.environ.setdefault("DEFAULT_USER_LAST_NAME", "User")
