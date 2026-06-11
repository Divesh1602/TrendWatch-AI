from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from .config import DATABASE_URL


class Base(DeclarativeBase):
    pass


if DATABASE_URL.startswith("sqlite"):
    engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
else:
    # Free-tier Postgres (Neon, Supabase) closes idle connections; pre-ping and
    # recycling keep the pool healthy instead of throwing stale-connection errors.
    engine = create_engine(
        DATABASE_URL,
        pool_pre_ping=True,
        pool_recycle=300,
        pool_size=5,
        max_overflow=5,
    )

SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


_NEW_COLUMNS = [
    ("articles", "ai_summary", "TEXT NOT NULL DEFAULT ''"),
    ("discoveries", "summary", "TEXT NOT NULL DEFAULT ''"),
]


def run_migrations() -> None:
    """Add columns introduced after the table was first created (SQLite-friendly)."""
    if not DATABASE_URL.startswith("sqlite"):
        return
    with engine.connect() as conn:
        for table, column, ddl in _NEW_COLUMNS:
            existing = {row[1] for row in conn.execute(text(f"PRAGMA table_info({table})"))}
            if existing and column not in existing:
                conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {ddl}"))
        conn.commit()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
