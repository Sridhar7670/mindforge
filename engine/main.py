import logging

from fastapi import FastAPI

from config import settings

logging.basicConfig(
    level=getattr(logging, settings.log_level.upper(), logging.INFO),
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)

app = FastAPI(title="MindForge Engine", version="0.1.0")


@app.get("/health")
def health() -> dict[str, str]:
    """Liveness check for Docker and Express API."""
    return {"status": "ok"}
