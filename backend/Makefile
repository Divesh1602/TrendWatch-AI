# TrendWatch AI backend — common tasks
#
# Uses whichever Python is active (activate your virtualenv first).
# Override with: make run PYTHON=/path/to/python
#
#   make setup    install dependencies into the active env, create .env
#   make run      run the API server
#   make dev      run the API server with auto-reload
#   make clean    remove the database

PYTHON ?= python3
PIP    := $(PYTHON) -m pip

.PHONY: setup run dev clean

setup:
	$(PIP) install -q -r requirements.txt
	@test -f .env || cp .env.example .env
	@echo "✔ backend ready — set GROQ_API_KEY in .env to enable Groq"

run:
	$(PYTHON) main.py

dev:
	TW_RELOAD=true $(PYTHON) main.py

clean:
	rm -rf trendwatch.db
