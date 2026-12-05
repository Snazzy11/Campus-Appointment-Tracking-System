
# make outputs pretty
export FORCE_COLOR := 1

# Mark checks as fake targets
.PHONY: help setup setup-env setup-frontend setup-backend setup-hooks app-up web-up mobile-up build-web backend-up backend-down api-up db-up db-migrate db-revision require-message db-downgrade health status logs test-backend lint format format-check typecheck validate validate-backend validate-frontend frontend-lint frontend-format frontend-format-check frontend-typecheck frontend-doctor frontend-fix-deps import-osm events-extend seed-schedule testflight export-default-data clean reset

# Running `make` with no args also prints help
.DEFAULT_GOAL := help

##@ Help

# To document a target, add `## description` after it on the same line.
# To start a new group in the help output, add a `##@ Group name` line.
help: ## Show this help message
	@awk 'BEGIN {FS = ":.*## "} \
		/^##@/ {printf "\n\033[1m%s\033[0m\n", substr($$0, 5)} \
		/^[a-zA-Z0-9_-]+:.*## / {printf "  \033[36m%-24s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

##@ Setup

setup: setup-hooks setup-env setup-backend setup-frontend ## Install everything and set up git hooks
setup-env: ## Create .env from .env.example (keeps an existing .env)
	@test -f .env || (cp .env.example .env && echo "created .env from .env.example")
	@for key in $$(sed -n 's/^\([A-Z_]*\)=.*/\1/p' .env.example); do \
		grep -q "^$$key=" .env || echo "warning: .env is missing $$key; copy it from .env.example"; \
	done
setup-frontend: ## Install frontend packages from the lockfile
	@echo "downloading dependencies for the frontend from lockfiles"
	pnpm --dir front_end install --frozen-lockfile

setup-backend: ## Install backend packages from the lockfile
	@echo "syncing dependencies for the backend from lockfiles"
	uv sync --locked

setup-hooks: ## Use the repo's git hooks (.githooks/)
	@echo "setting up git hooks"
	git config core.hooksPath .githooks

##@ Cleanup

# Cache/build dirs and installed packages, found anywhere in the repo (except .git)
CACHE_DIRS := .venv node_modules .pnpm-store __pycache__ .ruff_cache .pytest_cache .mypy_cache .expo dist

clean: ## Delete caches and installed packages (.venv, node_modules, __pycache__, ...)
	@echo "removing caches and installed packages"
	find . -path ./.git -prune -o -type d \( $(foreach d,$(CACHE_DIRS),-name $(d) -o) -false \) -prune -exec rm -rf {} +
	find . -path ./.git -prune -o -name '*.tsbuildinfo' -type f -exec rm -f {} +

reset: clean setup-backend setup-frontend ## Delete all caches, then reinstall packages from the lockfiles

##@ Run

app-up: backend-up ## Start backend, run checks, then start the web app
	$(MAKE) health
	$(MAKE) status
	$(MAKE) web-up

web-up: ## Start the frontend in the browser
	@echo "using pnpm to start the front-end"
	pnpm --dir front_end web

mobile-up: ## Start the Expo dev server for phones/emulators (shows a QR code)
	@echo "starting Expo for phones and emulators; scan the QR code or press a / i"
	pnpm --dir front_end start

build-web: ## Build the web frontend into front_end/dist
	@echo "building the web frontend for shipping"
	pnpm --dir front_end build

backend-up: setup-env ## Build and start the API + database containers
	@echo "starting the api and db containers"
	docker compose up --build --wait
	$(MAKE) db-migrate

backend-down: ## Stop the API + database containers
	@echo "shutting down the backend"
	docker compose down

api-up: setup-env ## Run the API locally with auto-reload (no Docker)
	@echo "starting just the api"
	uv run uvicorn cats.api.main:app --reload --host 0.0.0.0 --port 8000

db-up: ## Start only the database container
	@echo "launching db docker instance"
	docker compose up -d --wait db

##@ Database migrations (Alembic)

db-migrate: setup-env db-up ## Start the db if needed, then apply all migrations
	@echo "applying database migrations"
	uv run alembic upgrade head

db-revision: require-message setup-env db-up ## Generate a migration from model changes: make db-revision m="add chats table"
	uv run alembic upgrade head
	uv run alembic revision --autogenerate -m "$(m)"

# Runs before db-revision starts the database, so a missing m= fails right away
require-message:
	@test -n "$(m)" || (echo 'usage: make db-revision m="describe the change"  (the m= is required)' && exit 1)

db-downgrade: setup-env ## Undo the most recent migration
	@echo "reverting the latest migration"
	uv run alembic downgrade -1

##@ Status and debugging

health: ## Check that the API is responding
	curl --fail --show-error --max-time 5 http://localhost:8000/api/health
	@echo

status: ## Show running containers
	docker compose ps

logs: ## Follow the API container's logs
	docker compose logs --follow --tail=100 app

##@ Backend checks

test-backend: ## Run backend tests
	@echo "running backend tests..."
	uv run pytest tests/backend

lint: ## Run backend linter (ruff)
	@echo "Running linter checks"
	uv run ruff check ./back_end

format: ## Run backend formatter (ruff)
	@echo "Running automatic formatting"
	uv run ruff format ./back_end

format-check: ## Run backend formatter with only checks
	@echo "Running formatter without auto-fixing"
	uv run ruff format --check ./back_end

typecheck: ## Run backend type checker (pyright)
	@echo "Running type checks"
	uv run pyright

validate-backend: ## Run all backend validations
	@echo "Running backend validations"
	$(MAKE) format-check
	$(MAKE) lint
	$(MAKE) typecheck

##@ Frontend checks

frontend-lint: ## Run frontend linter (ESLint)
	@echo "Running frontend linter checks"
	pnpm --dir front_end lint

frontend-format: ## Run frontend formatter (Prettier)
	@echo "Running frontend automatic formatting"
	pnpm --dir front_end format

frontend-format-check: ## Run frontend formatter with only checks
	@echo "Running frontend formatter without auto-fixing"
	pnpm --dir front_end format:check

frontend-typecheck: ## Run frontend type checker (TypeScript)
	@echo "Running frontend type checks"
	pnpm --dir front_end typecheck

frontend-doctor: ## Diagnose frontend dependency and config issues (expo-doctor)
	@echo "Running expo-doctor"
	cd front_end && pnpm dlx expo-doctor

frontend-fix-deps: ## Update frontend packages to the versions our Expo SDK expects (expo install --fix)
	@echo "Fixing frontend package versions"
	pnpm --dir front_end exec expo install --fix

validate-frontend: ## Run all frontend validations
	@echo "Running frontend validations"
	$(MAKE) frontend-format-check
	$(MAKE) frontend-lint
	$(MAKE) frontend-typecheck

##@ Ship

testflight: validate-frontend ## Check the frontend, then build iOS on EAS and upload it to TestFlight (requires eas login and apple credentials)
	@echo "building iOS on EAS and submitting to TestFlight (about 15-30 minutes)"
	cd front_end && pnpm dlx eas-cli@latest build --platform ios --profile production --auto-submit --non-interactive

##@ All checks

validate: validate-backend validate-frontend ## Run all backend and frontend checks (CI runs these plus test-backend)

##@ Scripts

import-osm: db-migrate ## Start and migrate the db if needed, then import data/greater_cmu_area.osm
	@echo "Filling database with data from 'data/greater_cmu_area.osm'"
	uv run python3 ./scripts/import_osm_locations.py

seed-schedule: db-migrate ## Start and migrate the db if needed, then give the default user from .env the sample events in data/schedule_info.json
	@echo "adding sample schedule events"
	uv run python3 ./scripts/add_schedule_info.py

export-default-data: ## Write the buildings, RSOs and sample schedule in data/ to the JSON the app bundles for builds without a backend
	uv run python3 ./scripts/export_default_data.py

events-extend: db-migrate ## Extend recurring calendar events to the 12-month horizon (run daily)
	@echo "extending event occurrences"
	uv run python3 ./scripts/extend_event_occurrences.py
