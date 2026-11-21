"""Conexión a MySQL con SQLAlchemy + PyMySQL.

Soporta dos formas de configuración vía variables de entorno (`.env` en local o
panel de variables en Render/cloud):
1. `DATABASE_URL` (ej. URI de Aiven o `mysql+pymysql://...`)
2. Variables separadas: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`

Además soporta SSL opcional (`DB_SSL=true` y `DB_SSL_CA` opcional) para Aiven
MySQL y reconexión automática (`pool_pre_ping=True`, `pool_recycle=280`).
"""
import logging
import os
import ssl
from collections.abc import Generator
from functools import lru_cache
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from sqlalchemy import create_engine, inspect
from sqlalchemy.engine import URL, make_url
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

# Carga backend/.env primero y el .env del CWD como respaldo, sin pisar
# variables ya definidas en el entorno (Render, systemd, Docker, etc.).
_ENV_PATH = Path(__file__).resolve().parent / ".env"
load_dotenv(_ENV_PATH)
load_dotenv()

logger = logging.getLogger("tucumax.db")


def _env_bool(name: str, default: bool = False) -> bool:
    raw = os.getenv(name)
    if raw is None or not raw.strip():
        return default
    return raw.strip().lower() in ("1", "true", "yes", "on", "si", "sí")


def _build_database_config() -> tuple[URL, dict[str, Any]]:
    raw_url = os.getenv("DATABASE_URL", "").strip()
    if raw_url:
        url = make_url(raw_url)
        # Varios proveedores cloud (incluido Aiven) entregan "mysql://..."
        # sin driver: lo forzamos a PyMySQL (100% Python, portable).
        if url.drivername in ("mysql", "mariadb"):
            url = url.set(drivername="mysql+pymysql")
    else:
        # Valores por defecto seguros sólo para desarrollo local.
        db_host = os.getenv("DB_HOST", "localhost").strip() or "localhost"
        db_port = int(os.getenv("DB_PORT", "3306").strip() or "3306")
        db_user = os.getenv("DB_USER", "root").strip() or "root"
        db_password = os.getenv("DB_PASSWORD", "")
        db_name = os.getenv("DB_NAME", "TucuMax").strip() or "TucuMax"
        url = URL.create(
            drivername="mysql+pymysql",
            username=db_user,
            password=db_password,
            host=db_host,
            port=db_port,
            database=db_name,
        )

    connect_args: dict[str, Any] = {}

    if url.drivername == "mysql+pymysql":
        query: dict[str, Any] = dict(url.query)
        query.setdefault("charset", "utf8mb4")

        # Aiven incluye `?ssl-mode=REQUIRED` en su Service URI, pero PyMySQL no
        # acepta `ssl-mode` como argumento: lo removemos y lo traducimos a SSL.
        raw_ssl_mode = query.pop("ssl-mode", None) or query.pop("ssl_mode", None)
        if isinstance(raw_ssl_mode, (list, tuple)):
            raw_ssl_mode = raw_ssl_mode[0] if raw_ssl_mode else None
        ssl_mode = raw_ssl_mode.strip().lower() if isinstance(raw_ssl_mode, str) else None

        raw_ssl_ca = query.pop("ssl_ca", None)
        if isinstance(raw_ssl_ca, (list, tuple)):
            raw_ssl_ca = raw_ssl_ca[0] if raw_ssl_ca else None
        ssl_ca = os.getenv("DB_SSL_CA", "").strip() or (
            raw_ssl_ca.strip() if isinstance(raw_ssl_ca, str) else ""
        )

        # DB_SSL tiene prioridad si está definida; si no, se infiere de la URI.
        db_ssl_env = os.getenv("DB_SSL")
        if db_ssl_env is not None and db_ssl_env.strip():
            use_ssl = _env_bool("DB_SSL", default=False)
        elif ssl_mode is not None:
            use_ssl = ssl_mode not in ("disabled", "false", "0", "none")
        elif ssl_ca:
            use_ssl = True
        else:
            use_ssl = False

        if use_ssl:
            if ssl_ca:
                ssl_ctx = ssl.create_default_context(cafile=ssl_ca)
                if hasattr(ssl, "VERIFY_X509_STRICT"):
                    ssl_ctx.verify_flags &= ~ssl.VERIFY_X509_STRICT
            else:
                # Aiven MySQL requiere TLS y usa CA propia: sin archivo ca.pem
                # habilitamos cifrado TLS sin fallar por certificado autofirmado.
                ssl_ctx = ssl.create_default_context()
                ssl_ctx.check_hostname = False
                ssl_ctx.verify_mode = ssl.CERT_NONE
            connect_args["ssl"] = ssl_ctx

        url = url.set(query=query)

    return url, connect_args


_db_url, _connect_args = _build_database_config()

engine = create_engine(
    _db_url,
    connect_args=_connect_args,
    pool_pre_ping=True,  # descarta conexiones muertas antes de usarlas
    pool_recycle=280,  # recicla antes del wait_timeout típico de MySQL en la nube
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
# Portabilidad de nombres de tabla (Windows <-> Ubuntu / Aiven)
# ---------------------------------------------------------------------------
# En Linux/Aiven los nombres de tabla distinguen mayúsculas. Si la base fue
# creada desde los scripts en MAYÚSCULAS (`CLIENTE`, `EVENTO`, etc.), se usan
# tal cual; si proviene de un dump de Windows en minúsculas, se resuelve el
# nombre real una única vez al arrancar.


@lru_cache(maxsize=1)
def _existing_tables() -> dict[str, str]:
    try:
        with engine.connect() as conn:
            names = inspect(conn).get_table_names()
    except Exception as exc:  # la BD puede no estar disponible al arrancar
        logger.warning(
            "No se pudieron leer las tablas (%s). Se usan los nombres en MAYÚSCULAS.", exc
        )
        return {}
    return {name.lower(): name for name in names}


def table_name(name: str) -> str:
    """Devuelve el nombre real (con su capitalización) de una tabla existente."""
    return _existing_tables().get(name.lower(), name)
