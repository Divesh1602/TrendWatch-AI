"""TrendWatch AI backend entrypoint.

    python main.py            # serve with settings from env / .env
    TW_RELOAD=true python main.py   # dev mode with auto-reload
"""

import uvicorn

from app.config import HOST, PORT, RELOAD


def run() -> None:
    uvicorn.run(
        "app.main:app",
        host=HOST,
        port=PORT,
        reload=RELOAD,
        log_level="info",
    )


if __name__ == "__main__":
    run()
