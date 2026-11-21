"""Conexión a MySQL con SQLAlchemy + PyMySQL.

Toda la configuración sale de una única variable de entorno: DATABASE_URL
(leída desde `.env` en local, o desde las variables del proveedor cloud).
"""
import logging
import os
from collections.abc import Generator
from functools import lru_cache

from dotenv import load_dotenv
from sqlalchemy import create_engine, inspect
from sqlalchemy.engine import URL, make_url
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

# No pisa variables que ya existan en el entorno (útil en Render/Railway/etc.).
load_dotenv()

logger = logging.getLogger("tucumax.db")


def _build_database_url() -> URL:
    raw = os.getenv("DATABASE_URL", "").strip()
    if not raw:
        raise RuntimeError(
            "Falta la variable DATABASE_URL. Copiá .env.example a .env y completala."
        )

    url = make_url(raw)
    # Varios proveedores cloud entregan "mysql://..." (sin driver):
    # lo forzamos a PyMySQL, que es 100% Python y no necesita librerías del SO.
    if url.drivername in ("mysql", "mariadb"):
        url = url.set(drivername="mysql+pymysql")
    # utf8mb4 para tildes, ñ y emojis sin sorpresas.
    if url.drivername == "mysql+pymysql" and "charset" not in url.query:
        url = url.update_query_dict({"charset": "utf8mb4"})
    return url


engine = create_engine(
    _build_database_url(),
    pool_pre_ping=True,  # descarta conexiones muertas antes de usarlas
    pool_recycle=280,  # recicla antes del wait_timeout típico de MySQL gestionado
)

SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    """Base declarativa para todos los modelos."""


def get_db() -> Generator[Session, None, None]:
    """Dependencia de FastAPI: una sesión por request."""
    db = SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Portabilidad de nombres de tabla (Windows <-> Ubuntu)
# ---------------------------------------------------------------------------
# MySQL en Windows guarda las tablas en minúsculas (lower_case_table_names=1),
# mientras que en Linux los nombres distinguen mayúsculas. Un dump hecho en
# Windows e importado en Ubuntu/cloud deja `tipo_alojamiento` en vez de
# `TIPO_ALOJAMIENTO`. Para que la API funcione en ambos casos, resolvemos el
# nombre real de cada tabla una sola vez al arrancar.


@lru_cache(maxsize=1)
def _existing_tables() -> dict[str, str]:
    try:
        with engine.connect() as conn:
            names = inspect(conn).get_table_names()
    except Exception as exc:  # la BD puede no estar disponible al arrancar
        logger.warning(
            "No se pudieron leer las tablas (%s). Se usan los nombres del script.", exc
        )
        return {}
    return {name.lower(): name for name in names}


def table_name(name: str) -> str:
    """Devuelve el nombre real (con su capitalización) de una tabla existente."""
    return _existing_tables().get(name.lower(), name)
