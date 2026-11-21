"""API REST de TucuMax (FastAPI + SQLAlchemy + PyMySQL).

Ejecutar en local:
    uvicorn main:app --reload

Documentación interactiva: /docs (Swagger) y /redoc.
"""
import logging
import os
from collections.abc import Callable, Iterable
from datetime import date, timedelta
from typing import Any, Optional

from fastapi import APIRouter, Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy import inspect as sa_inspect
from sqlalchemy import case, func, or_, select, text, update
from sqlalchemy.exc import IntegrityError, OperationalError
from sqlalchemy.orm import Session, selectinload, undefer

import models as m
import schemas as s
from database import engine, get_db
from database import table_name as tn
from security import hash_password, verify_password

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("tucumax.api")

app = FastAPI(
    title="TucuMax API",
    version="1.0.0",
    description="Backend de la plataforma de turismo TucuMax: alojamientos, "
    "restaurantes, lugares turísticos, circuitos, eventos y reservas.",
)

# CORS configurable por variable de entorno ALLOWED_ORIGINS (separada por comas).
# Por defecto permite Vite en desarrollo local; en Render basta agregar la URL de Vercel.
_DEFAULT_ALLOWED_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173"


def _parse_allowed_origins() -> list[str]:
    raw = os.getenv("ALLOWED_ORIGINS", "").strip() or _DEFAULT_ALLOWED_ORIGINS
    origins = [origin.strip().rstrip("/") for origin in raw.split(",") if origin.strip()]
    return origins or ["http://localhost:5173"]


_allowed_origins = _parse_allowed_origins()
_allow_wildcard = "*" in _allowed_origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if _allow_wildcard else _allowed_origins,
    allow_credentials=not _allow_wildcard,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Manejo de errores de base de datos -> respuestas HTTP claras
# ---------------------------------------------------------------------------
_ERRORES_MYSQL = {
    1048: (422, "Falta un campo obligatorio."),
    1062: (409, "Ya existe un registro con esos datos."),
    1451: (409, "No se puede eliminar o modificar: otros registros dependen de este."),
    1452: (422, "Alguna de las referencias (id_...) no existe."),
}


@app.exception_handler(IntegrityError)
async def integrity_error_handler(request: Request, exc: IntegrityError) -> JSONResponse:
    args = getattr(exc.orig, "args", ())
    codigo = args[0] if args else None
    status_code, detalle = _ERRORES_MYSQL.get(codigo, (409, "Conflicto de integridad de datos."))
    logger.warning("IntegrityError en %s: %s", request.url.path, exc.orig)
    return JSONResponse(status_code=status_code, content={"detail": detalle})


@app.exception_handler(OperationalError)
async def operational_error_handler(request: Request, exc: OperationalError) -> JSONResponse:
    logger.error("Error de base de datos en %s: %s", request.url.path, exc.orig)
    return JSONResponse(
        status_code=503, content={"detail": "Error al comunicarse con la base de datos."}
    )


# ---------------------------------------------------------------------------
# Helpers genéricos
# ---------------------------------------------------------------------------
class Paginacion:
    def __init__(
        self,
        skip: int = Query(0, ge=0, description="Registros a saltear"),
        limit: int = Query(50, ge=1, le=200, description="Máximo de registros"),
    ):
        self.skip = skip
        self.limit = limit


def _pk(model: type[m.Base]):
    return sa_inspect(model).primary_key[0]


def get_or_404(db: Session, model: type[m.Base], pk: Any, options: Iterable = ()) -> Any:
    obj = db.get(model, pk, options=list(options))
    if obj is None:
        raise HTTPException(404, f"{model.__name__} con id {pk} no encontrado")
    return obj


def aplicar_cambios(obj: m.Base, datos: dict[str, Any]) -> None:
    """Aplica un PATCH parcial respetando las columnas NOT NULL del esquema."""
    tabla = sa_inspect(obj).mapper.local_table
    for campo, valor in datos.items():
        if valor is None and not tabla.c[campo].nullable:
            raise HTTPException(422, f"El campo '{campo}' no puede ser nulo")
        setattr(obj, campo, valor)


def guardar(db: Session, obj: m.Base) -> Any:
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


TODAS_LAS_OPS = frozenset({"list", "get", "create", "update", "delete"})


def crud_router(
    model: type[m.Base],
    *,
    prefix: str,
    tag: str,
    create_schema: type[BaseModel],
    update_schema: type[BaseModel],
    read_schema: type[BaseModel],
    ops: Iterable[str] = TODAS_LAS_OPS,
    soft_delete: bool = False,
    load: Iterable = (),
    validar: Optional[Callable[[Any, Session], None]] = None,
) -> APIRouter:
    """Genera las rutas CRUD estándar de una tabla con PK simple.

    - soft_delete: DELETE marca activo=False en vez de borrar la fila.
    - load: opciones de carga (selectinload...) para evitar consultas N+1.
    - validar: reglas de negocio extra sobre el objeto antes de guardar.
    """
    router = APIRouter(prefix=prefix, tags=[tag])
    pk = _pk(model)
    load = tuple(load)
    ops = set(ops)

    if "list" in ops:

        @router.get("", response_model=list[read_schema], summary=f"Listar ({tag})")
        def listar(pag: Paginacion = Depends(), db: Session = Depends(get_db)):
            stmt = select(model).options(*load).order_by(pk).offset(pag.skip).limit(pag.limit)
            return db.scalars(stmt).all()

    if "get" in ops:

        @router.get("/{item_id}", response_model=read_schema, summary=f"Obtener por id ({tag})")
        def obtener(item_id: int, db: Session = Depends(get_db)):
            return get_or_404(db, model, item_id, load)

    if "create" in ops:

        @router.post("", response_model=read_schema, status_code=201, summary=f"Crear ({tag})")
        def crear(payload: create_schema, db: Session = Depends(get_db)):
            obj = model(**payload.model_dump())
            if validar:
                validar(obj, db)
            return guardar(db, obj)

    if "update" in ops:

        @router.patch(
            "/{item_id}", response_model=read_schema, summary=f"Actualizar parcialmente ({tag})"
        )
        def actualizar(item_id: int, payload: update_schema, db: Session = Depends(get_db)):
            obj = get_or_404(db, model, item_id)
            aplicar_cambios(obj, payload.model_dump(exclude_unset=True))
            if validar:
                validar(obj, db)
            return guardar(db, obj)

    if "delete" in ops:
        resumen = f"Dar de baja ({tag})" if soft_delete else f"Eliminar ({tag})"

        @router.delete("/{item_id}", status_code=204, summary=resumen)
        def eliminar(item_id: int, db: Session = Depends(get_db)) -> Response:
            obj = get_or_404(db, model, item_id)
            if soft_delete:
                obj.activo = False
            else:
                db.delete(obj)
            db.commit()
            return Response(status_code=204)

    return router


def rutas_hijos(
    router: APIRouter,
    parent: type[m.Base],
    child: type[m.Base],
    fk: str,
    read_schema: type[BaseModel],
    path: str,
    *,
    order_by: Any = None,
    load: Iterable = (),
) -> None:
    """GET /{id}/<path>: lista los registros hijos (relación 1:N)."""
    load = tuple(load)
    orden = order_by if order_by is not None else _pk(child)

    @router.get(
        f"/{{item_id}}/{path}",
        response_model=list[read_schema],
        summary=f"Listar {path} de {parent.__name__}",
    )
    def listar_hijos(item_id: int, pag: Paginacion = Depends(), db: Session = Depends(get_db)):
        get_or_404(db, parent, item_id)
        stmt = (
            select(child)
            .where(getattr(child, fk) == item_id)
            .options(*load)
            .order_by(orden)
            .offset(pag.skip)
            .limit(pag.limit)
        )
        return db.scalars(stmt).all()


def rutas_n_a_m(
    router: APIRouter,
    parent: type[m.Base],
    attr: str,
    child: type[m.Base],
    read_schema: type[BaseModel],
    path: str,
) -> None:
    """Gestión de una relación N:M (tabla intermedia) desde el lado `parent`."""
    child_pk = _pk(child)
    nombre_pk = child_pk.key

    @router.get(
        f"/{{item_id}}/{path}",
        response_model=list[read_schema],
        summary=f"Listar {path} de {parent.__name__}",
    )
    def listar_relacion(item_id: int, db: Session = Depends(get_db)):
        return getattr(get_or_404(db, parent, item_id), attr)

    @router.put(
        f"/{{item_id}}/{path}",
        response_model=list[read_schema],
        summary=f"Reemplazar {path} de {parent.__name__}",
    )
    def reemplazar_relacion(item_id: int, payload: s.IdsPayload, db: Session = Depends(get_db)):
        obj = get_or_404(db, parent, item_id)
        ids = set(payload.ids)
        hijos = db.scalars(select(child).where(child_pk.in_(ids))).all() if ids else []
        faltantes = ids - {getattr(h, nombre_pk) for h in hijos}
        if faltantes:
            raise HTTPException(404, f"No existen {child.__name__}: {sorted(faltantes)}")
        setattr(obj, attr, list(hijos))
        db.commit()
        return getattr(obj, attr)

    @router.post(
        f"/{{item_id}}/{path}/{{child_id}}",
        response_model=list[read_schema],
        status_code=201,
        summary=f"Asociar un elemento a {path} de {parent.__name__}",
    )
    def agregar_relacion(item_id: int, child_id: int, db: Session = Depends(get_db)):
        obj = get_or_404(db, parent, item_id)
        hijo = get_or_404(db, child, child_id)
        coleccion = getattr(obj, attr)
        if hijo not in coleccion:
            coleccion.append(hijo)
            db.commit()
        return coleccion

    @router.delete(
        f"/{{item_id}}/{path}/{{child_id}}",
        status_code=204,
        summary=f"Quitar un elemento de {path} de {parent.__name__}",
    )
    def quitar_relacion(item_id: int, child_id: int, db: Session = Depends(get_db)) -> Response:
        obj = get_or_404(db, parent, item_id)
        coleccion = getattr(obj, attr)
        hijo = next((h for h in coleccion if getattr(h, nombre_pk) == child_id), None)
        if hijo is None:
            raise HTTPException(404, f"{child.__name__} {child_id} no está asociado")
        coleccion.remove(hijo)
        db.commit()
        return Response(status_code=204)


def ruta_like(router: APIRouter, model: type[m.Base], read_schema: type[BaseModel]) -> None:
    """POST /{id}/like: incrementa cant_likes; DELETE /{id}/like o POST /{id}/unlike: decrementa cant_likes."""
    pk = _pk(model)

    @router.post("/{item_id}/like", response_model=read_schema, summary="Sumar un like")
    def dar_like(item_id: int, db: Session = Depends(get_db)):
        resultado = db.execute(
            update(model).where(pk == item_id).values(cant_likes=model.cant_likes + 1)
        )
        if resultado.rowcount == 0:
            raise HTTPException(404, f"{model.__name__} con id {item_id} no encontrado")
        db.commit()
        return db.get(model, item_id, populate_existing=True)

    @router.delete("/{item_id}/like", response_model=read_schema, summary="Quitar un like")
    @router.post("/{item_id}/unlike", response_model=read_schema, summary="Quitar un like (alias)")
    def quitar_like(item_id: int, db: Session = Depends(get_db)):
        resultado = db.execute(
            update(model)
            .where(pk == item_id)
            .values(cant_likes=case((model.cant_likes > 0, model.cant_likes - 1), else_=0))
        )
        if resultado.rowcount == 0:
            raise HTTPException(404, f"{model.__name__} con id {item_id} no encontrado")
        db.commit()
        return db.get(model, item_id, populate_existing=True)


def _buscar(stmt, q: Optional[str], *columnas):
    if q:
        patron = f"%{q.strip()}%"
        stmt = stmt.where(or_(*(col.ilike(patron) for col in columnas)))
    return stmt


# ---------------------------------------------------------------------------
# Sistema
# ---------------------------------------------------------------------------
@app.get("/", tags=["Sistema"], summary="Información de la API")
def raiz():
    return {"name": "TucuMax API", "version": app.version, "docs": "/docs"}


@app.get("/health", tags=["Sistema"], summary="Healthcheck (incluye la BD)")
def health():
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception as exc:
        logger.error("Healthcheck falló: %s", exc)
        return JSONResponse(status_code=503, content={"status": "error", "database": "down"})
    return {"status": "ok", "database": "ok"}


# ---------------------------------------------------------------------------
# Catálogos
# ---------------------------------------------------------------------------
catalogos = [
    crud_router(
        m.TipoAlojamiento,
        prefix="/tipos-alojamiento",
        tag="Catálogos",
        create_schema=s.TipoAlojamientoCreate,
        update_schema=s.TipoAlojamientoUpdate,
        read_schema=s.TipoAlojamientoRead,
    ),
    crud_router(
        m.Servicio,
        prefix="/servicios",
        tag="Catálogos",
        create_schema=s.ServicioCreate,
        update_schema=s.ServicioUpdate,
        read_schema=s.ServicioRead,
    ),
    crud_router(
        m.TipoComida,
        prefix="/tipos-comida",
        tag="Catálogos",
        create_schema=s.TipoComidaCreate,
        update_schema=s.TipoComidaUpdate,
        read_schema=s.TipoComidaRead,
    ),
    crud_router(
        m.CaracteristicaResto,
        prefix="/caracteristicas-resto",
        tag="Catálogos",
        create_schema=s.CaracteristicaRestoCreate,
        update_schema=s.CaracteristicaRestoUpdate,
        read_schema=s.CaracteristicaRestoRead,
    ),
    crud_router(
        m.Localidad,
        prefix="/localidades",
        tag="Catálogos",
        create_schema=s.LocalidadCreate,
        update_schema=s.LocalidadUpdate,
        read_schema=s.LocalidadRead,
    ),
    crud_router(
        m.TipoEvento,
        prefix="/tipos-evento",
        tag="Catálogos",
        create_schema=s.TipoEventoCreate,
        update_schema=s.TipoEventoUpdate,
        read_schema=s.TipoEventoRead,
    ),
    crud_router(
        m.Sponsor,
        prefix="/sponsors",
        tag="Catálogos",
        create_schema=s.SponsorCreate,
        update_schema=s.SponsorUpdate,
        read_schema=s.SponsorRead,
    ),
]


# ---------------------------------------------------------------------------
# Alojamientos
# ---------------------------------------------------------------------------
_carga_alojamiento = (selectinload(m.Alojamiento.tipo), selectinload(m.Alojamiento.imagenes))

alojamientos = crud_router(
    m.Alojamiento,
    prefix="/alojamientos",
    tag="Alojamientos",
    create_schema=s.AlojamientoCreate,
    update_schema=s.AlojamientoUpdate,
    read_schema=s.AlojamientoRead,
    ops={"create", "update", "delete"},
    soft_delete=True,
)


@alojamientos.get("", response_model=list[s.AlojamientoRead], summary="Listar alojamientos")
def listar_alojamientos(
    pag: Paginacion = Depends(),
    q: Optional[str] = Query(None, max_length=45, description="Nombre o dirección"),
    id_tipo_alojamiento: Optional[int] = None,
    id_servicio: Optional[int] = Query(None, description="Sólo los que ofrecen ese servicio"),
    incluir_inactivos: bool = False,
    db: Session = Depends(get_db),
):
    stmt = select(m.Alojamiento).options(*_carga_alojamiento)
    if not incluir_inactivos:
        stmt = stmt.where(m.Alojamiento.activo.is_(True))
    stmt = _buscar(stmt, q, m.Alojamiento.nombre_alojamiento, m.Alojamiento.direccion)
    if id_tipo_alojamiento is not None:
        stmt = stmt.where(m.Alojamiento.id_tipo_alojamiento == id_tipo_alojamiento)
    if id_servicio is not None:
        stmt = stmt.where(m.Alojamiento.servicios.any(m.Servicio.id_servicio == id_servicio))
    stmt = stmt.order_by(m.Alojamiento.id_alojamiento).offset(pag.skip).limit(pag.limit)
    return db.scalars(stmt).all()


@alojamientos.get(
    "/{item_id}", response_model=s.AlojamientoDetalle, summary="Detalle de un alojamiento"
)
def obtener_alojamiento(item_id: int, db: Session = Depends(get_db)):
    return get_or_404(
        db,
        m.Alojamiento,
        item_id,
        (
            *_carga_alojamiento,
            selectinload(m.Alojamiento.servicios),
            selectinload(m.Alojamiento.habitaciones).selectinload(m.Habitacion.servicios),
        ),
    )


rutas_n_a_m(alojamientos, m.Alojamiento, "servicios", m.Servicio, s.ServicioRead, "servicios")
rutas_hijos(
    alojamientos,
    m.Alojamiento,
    m.Habitacion,
    "id_alojamiento",
    s.HabitacionRead,
    "habitaciones",
    load=(selectinload(m.Habitacion.servicios),),
)
rutas_hijos(
    alojamientos, m.Alojamiento, m.ImgAlojamiento, "id_alojamiento", s.ImgAlojamientoRead, "imagenes"
)
rutas_hijos(
    alojamientos,
    m.Alojamiento,
    m.ComentarioHotel,
    "id_alojamiento",
    s.ComentarioHotelRead,
    "comentarios",
    order_by=m.ComentarioHotel.fecha_publicacion.desc(),
)


# ---------------------------------------------------------------------------
# Habitaciones (+ disponibilidad)
# ---------------------------------------------------------------------------
habitaciones = crud_router(
    m.Habitacion,
    prefix="/habitaciones",
    tag="Habitaciones",
    create_schema=s.HabitacionCreate,
    update_schema=s.HabitacionUpdate,
    read_schema=s.HabitacionRead,
    soft_delete=True,
    load=(selectinload(m.Habitacion.servicios),),
)
rutas_n_a_m(habitaciones, m.Habitacion, "servicios", m.Servicio, s.ServicioRead, "servicios")


def unidades_libres(db: Session, habitacion: m.Habitacion, inicio: date, dias: int) -> int:
    """Unidades libres de una habitación para TODAS las noches del rango pedido.

    Calcula la ocupación noche por noche (reservas no canceladas) y devuelve
    stock - ocupación máxima.
    """
    fin = inicio + timedelta(days=dias)
    filas = db.execute(
        select(m.ReservaHabitacion.fecha_inicio, m.ReservaHabitacion.cantidad_dias)
        .join(m.ReservaHabitacion.reserva)
        .where(
            m.ReservaHabitacion.id_habitacion == habitacion.id_habitacion,
            m.Reserva.cancelado.is_(False),
            m.ReservaHabitacion.fecha_inicio < fin,
        )
    ).all()
    ocupacion = [0] * dias
    for fecha_ini, noches in filas:
        desde = (fecha_ini - inicio).days
        for i in range(max(desde, 0), min(desde + noches, dias)):
            ocupacion[i] += 1
    return habitacion.stock - max(ocupacion, default=0)


@habitaciones.get(
    "/{item_id}/disponibilidad",
    response_model=s.DisponibilidadRead,
    summary="Consultar disponibilidad para un rango de fechas",
)
def disponibilidad_habitacion(
    item_id: int,
    fecha_inicio: date,
    cantidad_dias: int = Query(..., ge=1, le=365),
    db: Session = Depends(get_db),
):
    hab = get_or_404(db, m.Habitacion, item_id)
    libres = max(unidades_libres(db, hab, fecha_inicio, cantidad_dias), 0) if hab.activo else 0
    return s.DisponibilidadRead(
        id_habitacion=hab.id_habitacion,
        fecha_inicio=fecha_inicio,
        cantidad_dias=cantidad_dias,
        stock=hab.stock,
        unidades_libres=libres,
        disponible=libres > 0,
    )


# ---------------------------------------------------------------------------
# Clientes y datos de contacto
# ---------------------------------------------------------------------------
clientes = crud_router(
    m.Cliente,
    prefix="/clientes",
    tag="Clientes",
    create_schema=s.ClienteCreate,
    update_schema=s.ClienteUpdate,
    read_schema=s.ClienteRead,
    ops={"delete"},
    soft_delete=True,
)

_carga_cliente_detalle = (
    selectinload(m.Cliente.telefonos),
    selectinload(m.Cliente.emails),
    selectinload(m.Cliente.medios_pago),
)


def _dni_en_uso(db: Session, dni: str, excluir_id_cliente: Optional[int] = None) -> bool:
    """El dni_pasaporte es UNIQUE, no puede repetirse entre clientes."""
    stmt = select(m.Cliente.id_cliente).where(m.Cliente.dni_pasaporte == dni.strip())
    if excluir_id_cliente is not None:
        stmt = stmt.where(m.Cliente.id_cliente != excluir_id_cliente)
    return db.scalars(stmt.limit(1)).first() is not None


def _email_en_uso(
    db: Session,
    email: str,
    excluir_id_email: Optional[int] = None,
    excluir_id_cliente: Optional[int] = None,
) -> bool:
    """El email identifica al cliente en el login, así que no puede repetirse."""
    stmt = select(m.Email.id_email).where(func.lower(m.Email.email) == email.strip().lower())
    if excluir_id_email is not None:
        stmt = stmt.where(m.Email.id_email != excluir_id_email)
    if excluir_id_cliente is not None:
        stmt = stmt.where(m.Email.id_cliente != excluir_id_cliente)
    return db.scalars(stmt.limit(1)).first() is not None


def _validar_email(email: m.Email, db: Session) -> None:
    if _email_en_uso(db, email.email, email.id_email):
        raise HTTPException(409, "El email ya está registrado")


@clientes.post(
    "", response_model=s.ClienteDetalle, status_code=201, summary="Registrar un cliente"
)
def registrar_cliente(payload: s.ClienteCreate, db: Session = Depends(get_db)):
    """Crea el cliente guardando nombre, apellido, dni_pasaporte, nacionalidad y hash SHA-256 de la contraseña.

    Si el body trae `email` o `telefono`, se insertan en su respectiva tabla.
    """
    if _dni_en_uso(db, payload.dni_pasaporte):
        raise HTTPException(409, "El DNI/Pasaporte ya está registrado")

    datos = payload.model_dump(exclude={"password", "email", "telefono"})
    cliente = m.Cliente(**datos, password_hash=hash_password(payload.password))
    if payload.email:
        if _email_en_uso(db, payload.email):
            raise HTTPException(409, "El email ya está registrado")
        cliente.emails.append(m.Email(email=payload.email))
    if payload.telefono:
        cliente.telefonos.append(m.Telefono(nro_telefono=payload.telefono))
    db.add(cliente)
    db.commit()
    return get_or_404(db, m.Cliente, cliente.id_cliente, _carga_cliente_detalle)


@clientes.get("", response_model=list[s.ClienteRead], summary="Listar clientes")
def listar_clientes(
    pag: Paginacion = Depends(),
    q: Optional[str] = Query(None, max_length=45, description="Nombre, apellido o DNI"),
    incluir_inactivos: bool = False,
    db: Session = Depends(get_db),
):
    stmt = select(m.Cliente)
    if not incluir_inactivos:
        stmt = stmt.where(m.Cliente.activo.is_(True))
    stmt = _buscar(stmt, q, m.Cliente.nombre, m.Cliente.apellido, m.Cliente.dni_pasaporte)
    stmt = stmt.order_by(m.Cliente.id_cliente).offset(pag.skip).limit(pag.limit)
    return db.scalars(stmt).all()


@clientes.get("/{item_id}", response_model=s.ClienteDetalle, summary="Detalle de un cliente")
def obtener_cliente(item_id: int, db: Session = Depends(get_db)):
    return get_or_404(db, m.Cliente, item_id, _carga_cliente_detalle)


def _actualizar_cliente_logic(item_id: int, payload: s.ClienteUpdate, db: Session) -> m.Cliente:
    cliente = get_or_404(db, m.Cliente, item_id, _carga_cliente_detalle)

    if payload.dni_pasaporte and payload.dni_pasaporte.strip() != cliente.dni_pasaporte:
        if _dni_en_uso(db, payload.dni_pasaporte, item_id):
            raise HTTPException(409, "El DNI/Pasaporte ya está registrado")

    datos = payload.model_dump(exclude_unset=True)

    campos_perfil = (
        "nombre",
        "apellido",
        "dni_pasaporte",
        "nacionalidad",
        "fecha_nacimiento",
        "genero",
        "activo",
    )
    for campo in campos_perfil:
        if campo in datos:
            valor = datos[campo]
            if valor is None:
                raise HTTPException(422, f"El campo '{campo}' no puede ser nulo")
            setattr(cliente, campo, valor)

    if "password" in datos and datos["password"]:
        cliente.password_hash = hash_password(datos["password"])

    if "telefonos" in datos and datos["telefonos"] is not None:
        cliente.telefonos.clear()
        for tel in datos["telefonos"]:
            cliente.telefonos.append(m.Telefono(nro_telefono=tel))

    if "emails" in datos and datos["emails"] is not None:
        for em in datos["emails"]:
            if _email_en_uso(db, em, excluir_id_cliente=item_id):
                raise HTTPException(409, f"El email '{em}' ya está registrado")
        cliente.emails.clear()
        for em in datos["emails"]:
            cliente.emails.append(m.Email(email=em))

    if "medios_pago" in datos and datos["medios_pago"] is not None:
        cliente.medios_pago.clear()
        for mp in datos["medios_pago"]:
            cliente.medios_pago.append(m.MedioPago(nombre_metodo=mp))

    db.commit()
    return get_or_404(db, m.Cliente, item_id, _carga_cliente_detalle)


@clientes.put(
    "/{item_id}", response_model=s.ClienteDetalle, summary="Actualizar perfil de cliente (PUT)"
)
def actualizar_cliente_put(item_id: int, payload: s.ClienteUpdate, db: Session = Depends(get_db)):
    return _actualizar_cliente_logic(item_id, payload, db)


@clientes.patch(
    "/{item_id}", response_model=s.ClienteDetalle, summary="Actualizar parcialmente perfil de cliente (PATCH)"
)
def actualizar_cliente_patch(item_id: int, payload: s.ClienteUpdate, db: Session = Depends(get_db)):
    return _actualizar_cliente_logic(item_id, payload, db)


rutas_hijos(clientes, m.Cliente, m.Telefono, "id_cliente", s.TelefonoRead, "telefonos")
rutas_hijos(clientes, m.Cliente, m.Email, "id_cliente", s.EmailRead, "emails")
rutas_hijos(clientes, m.Cliente, m.MedioPago, "id_cliente", s.MedioPagoRead, "medios-pago")


# --- Endpoints directos para agregar y eliminar teléfonos, emails y medios de pago del cliente ---
@clientes.post(
    "/{item_id}/telefonos",
    response_model=s.TelefonoRead,
    status_code=201,
    summary="Agregar teléfono al cliente",
)
def agregar_telefono_cliente(
    item_id: int, payload: s.TelefonoClienteCreate, db: Session = Depends(get_db)
):
    cliente = get_or_404(db, m.Cliente, item_id)
    tel = m.Telefono(nro_telefono=payload.nro_telefono, id_cliente=cliente.id_cliente)
    db.add(tel)
    db.commit()
    db.refresh(tel)
    return tel


@clientes.delete(
    "/{item_id}/telefonos/{id_telefono}",
    status_code=204,
    summary="Eliminar teléfono del cliente",
)
def eliminar_telefono_cliente(
    item_id: int, id_telefono: int, db: Session = Depends(get_db)
) -> Response:
    get_or_404(db, m.Cliente, item_id)
    tel = db.get(m.Telefono, id_telefono)
    if tel is None or tel.id_cliente != item_id:
        raise HTTPException(404, f"Teléfono {id_telefono} no encontrado para este cliente")
    db.delete(tel)
    db.commit()
    return Response(status_code=204)


@clientes.post(
    "/{item_id}/emails",
    response_model=s.EmailRead,
    status_code=201,
    summary="Agregar email al cliente",
)
def agregar_email_cliente(
    item_id: int, payload: s.EmailClienteCreate, db: Session = Depends(get_db)
):
    cliente = get_or_404(db, m.Cliente, item_id)
    if _email_en_uso(db, payload.email):
        raise HTTPException(409, "El email ya está registrado")
    email_obj = m.Email(email=payload.email, id_cliente=cliente.id_cliente)
    db.add(email_obj)
    db.commit()
    db.refresh(email_obj)
    return email_obj


@clientes.delete(
    "/{item_id}/emails/{id_email}",
    status_code=204,
    summary="Eliminar email del cliente",
)
def eliminar_email_cliente(
    item_id: int, id_email: int, db: Session = Depends(get_db)
) -> Response:
    get_or_404(db, m.Cliente, item_id)
    email_obj = db.get(m.Email, id_email)
    if email_obj is None or email_obj.id_cliente != item_id:
        raise HTTPException(404, f"Email {id_email} no encontrado para este cliente")
    db.delete(email_obj)
    db.commit()
    return Response(status_code=204)


@clientes.post(
    "/{item_id}/medios-pago",
    response_model=s.MedioPagoRead,
    status_code=201,
    summary="Agregar medio de pago al cliente",
)
def agregar_medio_pago_cliente(
    item_id: int, payload: s.MedioPagoClienteCreate, db: Session = Depends(get_db)
):
    cliente = get_or_404(db, m.Cliente, item_id)
    medio = m.MedioPago(nombre_metodo=payload.nombre_metodo, id_cliente=cliente.id_cliente)
    db.add(medio)
    db.commit()
    db.refresh(medio)
    return medio


@clientes.delete(
    "/{item_id}/medios-pago/{id_medio}",
    status_code=204,
    summary="Eliminar medio de pago del cliente",
)
def eliminar_medio_pago_cliente(
    item_id: int, id_medio: int, db: Session = Depends(get_db)
) -> Response:
    get_or_404(db, m.Cliente, item_id)
    medio = db.get(m.MedioPago, id_medio)
    if medio is None or medio.id_cliente != item_id:
        raise HTTPException(404, f"Medio de pago {id_medio} no encontrado para este cliente")
    db.delete(medio)
    db.commit()
    return Response(status_code=204)

contacto = [
    crud_router(
        m.Telefono,
        prefix="/telefonos",
        tag="Clientes",
        create_schema=s.TelefonoCreate,
        update_schema=s.TelefonoUpdate,
        read_schema=s.TelefonoRead,
    ),
    crud_router(
        m.Email,
        prefix="/emails",
        tag="Clientes",
        create_schema=s.EmailCreate,
        update_schema=s.EmailUpdate,
        read_schema=s.EmailRead,
        validar=_validar_email,
    ),
    crud_router(
        m.MedioPago,
        prefix="/medios-pago",
        tag="Clientes",
        create_schema=s.MedioPagoCreate,
        update_schema=s.MedioPagoUpdate,
        read_schema=s.MedioPagoRead,
    ),
]


# ---------------------------------------------------------------------------
# Restaurantes
# ---------------------------------------------------------------------------
_carga_resto = (
    selectinload(m.Restaurante.imagenes),
    selectinload(m.Restaurante.tipos_comida),
    selectinload(m.Restaurante.caracteristicas),
)

restaurantes = crud_router(
    m.Restaurante,
    prefix="/restaurantes",
    tag="Restaurantes",
    create_schema=s.RestauranteCreate,
    update_schema=s.RestauranteUpdate,
    read_schema=s.RestauranteRead,
    ops={"get", "create", "update", "delete"},
    load=_carga_resto,
)


@restaurantes.get("", response_model=list[s.RestauranteRead], summary="Listar restaurantes")
def listar_restaurantes(
    pag: Paginacion = Depends(),
    q: Optional[str] = Query(None, max_length=45, description="Nombre o dirección"),
    id_tipo_comida: Optional[int] = None,
    id_caract: Optional[int] = None,
    db: Session = Depends(get_db),
):
    stmt = select(m.Restaurante).options(*_carga_resto)
    stmt = _buscar(stmt, q, m.Restaurante.nombre_resto, m.Restaurante.direccion)
    if id_tipo_comida is not None:
        stmt = stmt.where(
            m.Restaurante.tipos_comida.any(m.TipoComida.id_tipo_comida == id_tipo_comida)
        )
    if id_caract is not None:
        stmt = stmt.where(
            m.Restaurante.caracteristicas.any(m.CaracteristicaResto.id_caract == id_caract)
        )
    stmt = stmt.order_by(m.Restaurante.id_resto).offset(pag.skip).limit(pag.limit)
    return db.scalars(stmt).all()


rutas_n_a_m(
    restaurantes, m.Restaurante, "tipos_comida", m.TipoComida, s.TipoComidaRead, "tipos-comida"
)
rutas_n_a_m(
    restaurantes,
    m.Restaurante,
    "caracteristicas",
    m.CaracteristicaResto,
    s.CaracteristicaRestoRead,
    "caracteristicas",
)
rutas_hijos(restaurantes, m.Restaurante, m.ImgResto, "id_resto", s.ImgRestoRead, "imagenes")
rutas_hijos(
    restaurantes,
    m.Restaurante,
    m.ComentarioResto,
    "id_resto",
    s.ComentarioRestoRead,
    "comentarios",
    order_by=m.ComentarioResto.fecha_publicacion.desc(),
)


# ---------------------------------------------------------------------------
# Lugares turísticos, actividades y circuitos
# ---------------------------------------------------------------------------
lugares = crud_router(
    m.LugarTuristico,
    prefix="/lugares-turisticos",
    tag="Lugares turísticos",
    create_schema=s.LugarTuristicoCreate,
    update_schema=s.LugarTuristicoUpdate,
    read_schema=s.LugarTuristicoRead,
    ops={"create", "update", "delete"},
)


@lugares.get("", response_model=list[s.LugarTuristicoRead], summary="Listar lugares turísticos")
def listar_lugares(
    pag: Paginacion = Depends(),
    q: Optional[str] = Query(None, max_length=45, description="Nombre o dirección"),
    db: Session = Depends(get_db),
):
    stmt = select(m.LugarTuristico).options(selectinload(m.LugarTuristico.imagenes))
    stmt = _buscar(stmt, q, m.LugarTuristico.nombre_lugar, m.LugarTuristico.direccion)
    stmt = stmt.order_by(m.LugarTuristico.id_lugar_turistico).offset(pag.skip).limit(pag.limit)
    return db.scalars(stmt).all()


@lugares.get(
    "/{item_id}", response_model=s.LugarTuristicoDetalle, summary="Detalle de un lugar turístico"
)
def obtener_lugar(item_id: int, db: Session = Depends(get_db)):
    return get_or_404(
        db,
        m.LugarTuristico,
        item_id,
        (
            selectinload(m.LugarTuristico.imagenes),
            selectinload(m.LugarTuristico.actividades),
            selectinload(m.LugarTuristico.circuitos),
        ),
    )


rutas_hijos(
    lugares, m.LugarTuristico, m.Actividad, "id_lugar_turistico", s.ActividadRead, "actividades"
)
rutas_hijos(
    lugares, m.LugarTuristico, m.ImgTuristico, "id_lugar_turistico", s.ImgTuristicoRead, "imagenes"
)
rutas_hijos(
    lugares,
    m.LugarTuristico,
    m.ComentarioTuristico,
    "id_lugar_turistico",
    s.ComentarioTuristicoRead,
    "comentarios",
    order_by=m.ComentarioTuristico.fecha_publicacion.desc(),
)

actividades = crud_router(
    m.Actividad,
    prefix="/actividades",
    tag="Lugares turísticos",
    create_schema=s.ActividadCreate,
    update_schema=s.ActividadUpdate,
    read_schema=s.ActividadRead,
)

circuitos = crud_router(
    m.Circuito,
    prefix="/circuitos",
    tag="Circuitos",
    create_schema=s.CircuitoCreate,
    update_schema=s.CircuitoUpdate,
    read_schema=s.CircuitoRead,
    ops={"create", "update", "delete"},
    soft_delete=True,
)


@circuitos.get("", response_model=list[s.CircuitoRead], summary="Listar circuitos")
def listar_circuitos(
    pag: Paginacion = Depends(),
    q: Optional[str] = Query(None, max_length=45, description="Nombre"),
    incluir_inactivos: bool = False,
    db: Session = Depends(get_db),
):
    stmt = select(m.Circuito)
    if not incluir_inactivos:
        stmt = stmt.where(m.Circuito.activo.is_(True))
    stmt = _buscar(stmt, q, m.Circuito.nombre)
    stmt = stmt.order_by(m.Circuito.fecha_inicio, m.Circuito.id_circuito)
    return db.scalars(stmt.offset(pag.skip).limit(pag.limit)).all()


@circuitos.get("/{item_id}", response_model=s.CircuitoDetalle, summary="Detalle de un circuito")
def obtener_circuito(item_id: int, db: Session = Depends(get_db)):
    return get_or_404(
        db,
        m.Circuito,
        item_id,
        (selectinload(m.Circuito.lugares).selectinload(m.LugarTuristico.imagenes),),
    )


rutas_n_a_m(
    circuitos, m.Circuito, "lugares", m.LugarTuristico, s.LugarTuristicoRead, "lugares"
)


# ---------------------------------------------------------------------------
# Eventos
# ---------------------------------------------------------------------------
def _validar_evento(evento: m.Evento, db: Session) -> None:
    if evento.fecha_fin < evento.fecha_inicio:
        raise HTTPException(422, "fecha_fin no puede ser anterior a fecha_inicio")


eventos = crud_router(
    m.Evento,
    prefix="/eventos",
    tag="Eventos",
    create_schema=s.EventoCreate,
    update_schema=s.EventoUpdate,
    read_schema=s.EventoRead,
    ops={"create", "update", "delete"},
    validar=_validar_evento,
)


@eventos.get("", response_model=list[s.EventoRead], summary="Listar eventos")
def listar_eventos(
    pag: Paginacion = Depends(),
    q: Optional[str] = Query(None, max_length=45, description="Nombre del evento"),
    id_localidad: Optional[int] = None,
    id_tipo_evento: Optional[int] = None,
    desde: Optional[date] = Query(None, description="Eventos que terminan en o después de"),
    hasta: Optional[date] = Query(None, description="Eventos que empiezan en o antes de"),
    db: Session = Depends(get_db),
):
    stmt = (
        select(m.Evento)
        .outerjoin(m.Evento.localidad)
        .options(selectinload(m.Evento.imagenes))
    )
    if q:
        patron = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                m.Evento.nombre_evento.ilike(patron),
                m.Evento.descripcion.ilike(patron),
                m.Localidad.nombre_localidad.ilike(patron),
            )
        )
    if id_localidad is not None:
        stmt = stmt.where(m.Evento.id_localidad == id_localidad)
    if id_tipo_evento is not None:
        stmt = stmt.where(m.Evento.id_tipo_evento == id_tipo_evento)
    if desde is not None:
        stmt = stmt.where(m.Evento.fecha_fin >= desde)
    if hasta is not None:
        stmt = stmt.where(m.Evento.fecha_inicio < hasta + timedelta(days=1))
    stmt = stmt.order_by(m.Evento.fecha_inicio, m.Evento.id_evento)
    return db.scalars(stmt.offset(pag.skip).limit(pag.limit)).all()


@eventos.get("/{item_id}", response_model=s.EventoDetalle, summary="Detalle de un evento")
def obtener_evento(item_id: int, db: Session = Depends(get_db)):
    return get_or_404(
        db,
        m.Evento,
        item_id,
        (selectinload(m.Evento.imagenes), selectinload(m.Evento.sponsors)),
    )


rutas_n_a_m(eventos, m.Evento, "sponsors", m.Sponsor, s.SponsorRead, "sponsors")
rutas_hijos(eventos, m.Evento, m.ImgEvento, "id_evento", s.ImgEventoRead, "imagenes")
rutas_hijos(
    eventos,
    m.Evento,
    m.ComentarioEvento,
    "id_evento",
    s.ComentarioEventoRead,
    "comentarios",
    order_by=m.ComentarioEvento.fecha_publicacion.desc(),
)


# ---------------------------------------------------------------------------
# Imágenes y comentarios (CRUD plano)
# ---------------------------------------------------------------------------
imagenes = [
    crud_router(
        m.ImgAlojamiento,
        prefix="/imagenes-alojamiento",
        tag="Imágenes",
        create_schema=s.ImgAlojamientoCreate,
        update_schema=s.ImgAlojamientoUpdate,
        read_schema=s.ImgAlojamientoRead,
    ),
    crud_router(
        m.ImgResto,
        prefix="/imagenes-restaurante",
        tag="Imágenes",
        create_schema=s.ImgRestoCreate,
        update_schema=s.ImgRestoUpdate,
        read_schema=s.ImgRestoRead,
    ),
    crud_router(
        m.ImgTuristico,
        prefix="/imagenes-lugar",
        tag="Imágenes",
        create_schema=s.ImgTuristicoCreate,
        update_schema=s.ImgTuristicoUpdate,
        read_schema=s.ImgTuristicoRead,
    ),
    crud_router(
        m.ImgEvento,
        prefix="/imagenes-evento",
        tag="Imágenes",
        create_schema=s.ImgEventoCreate,
        update_schema=s.ImgEventoUpdate,
        read_schema=s.ImgEventoRead,
    ),
]

comentarios = []
for _model, _prefix, _create, _read in (
    (m.ComentarioHotel, "/comentarios-alojamiento", s.ComentarioHotelCreate, s.ComentarioHotelRead),
    (m.ComentarioResto, "/comentarios-restaurante", s.ComentarioRestoCreate, s.ComentarioRestoRead),
    (m.ComentarioTuristico, "/comentarios-lugar", s.ComentarioTuristicoCreate, s.ComentarioTuristicoRead),
    (m.ComentarioEvento, "/comentarios-evento", s.ComentarioEventoCreate, s.ComentarioEventoRead),
):
    _router = crud_router(
        _model,
        prefix=_prefix,
        tag="Comentarios",
        create_schema=_create,
        update_schema=s.ComentarioUpdate,
        read_schema=_read,
    )
    ruta_like(_router, _model, _read)
    comentarios.append(_router)


# ---------------------------------------------------------------------------
# Reservas
# ---------------------------------------------------------------------------
reservas = APIRouter(prefix="/reservas", tags=["Reservas"])

_carga_reserva = (
    selectinload(m.Reserva.habitaciones)
    .selectinload(m.ReservaHabitacion.habitacion)
    .selectinload(m.Habitacion.alojamiento),
    selectinload(m.Reserva.restaurantes).selectinload(m.ReservaResto.restaurante),
    selectinload(m.Reserva.circuitos).selectinload(m.ReservaCircuito.circuito),
    selectinload(m.Reserva.eventos).selectinload(m.ReservaEvento.evento),
)


def _consulta_reservas(id_cliente: Optional[int], incluir_canceladas: bool):
    stmt = select(m.Reserva).options(*_carga_reserva)
    if id_cliente is not None:
        stmt = stmt.where(m.Reserva.id_cliente == id_cliente)
    if not incluir_canceladas:
        stmt = stmt.where(m.Reserva.cancelado.is_(False))
    return stmt.order_by(m.Reserva.id_reserva.desc())


def _reserva_o_404(db: Session, id_reserva: int) -> m.Reserva:
    stmt = select(m.Reserva).where(m.Reserva.id_reserva == id_reserva).options(*_carga_reserva)
    reserva = db.scalars(stmt).first()
    if reserva is None:
        raise HTTPException(404, f"Reserva {id_reserva} no encontrada")
    return reserva


@reservas.get("", response_model=list[s.ReservaRead], summary="Listar reservas")
def listar_reservas(
    pag: Paginacion = Depends(),
    id_cliente: Optional[int] = None,
    incluir_canceladas: bool = False,
    db: Session = Depends(get_db),
):
    stmt = _consulta_reservas(id_cliente, incluir_canceladas)
    return db.scalars(stmt.offset(pag.skip).limit(pag.limit)).all()


@reservas.get("/{id_reserva}", response_model=s.ReservaRead, summary="Detalle de una reserva")
def obtener_reserva(id_reserva: int, db: Session = Depends(get_db)):
    return _reserva_o_404(db, id_reserva)


@reservas.post("", response_model=s.ReservaRead, status_code=201, summary="Crear una reserva")
def crear_reserva(payload: s.ReservaCreate, db: Session = Depends(get_db)):
    """Crea la reserva y todos sus ítems en una única transacción.

    - Congela el precio actual de cada habitación (precio_congelado).
    - Verifica stock noche por noche, bloqueando la fila de la habitación
      (SELECT ... FOR UPDATE) para evitar sobreventa con requests concurrentes.
    """
    cliente = get_or_404(db, m.Cliente, payload.id_cliente)
    if not cliente.activo:
        raise HTTPException(422, "El cliente está dado de baja")

    reserva = m.Reserva(id_cliente=cliente.id_cliente, cancelado=False)

    # Orden fijo de bloqueo para evitar deadlocks entre reservas simultáneas.
    for item in sorted(payload.habitaciones, key=lambda i: i.id_habitacion):
        hab = db.get(m.Habitacion, item.id_habitacion, with_for_update=True)
        if hab is None:
            raise HTTPException(404, f"Habitacion con id {item.id_habitacion} no encontrado")
        if not hab.activo or not hab.alojamiento.activo:
            raise HTTPException(422, f"La habitación {hab.id_habitacion} no está habilitada")
        if unidades_libres(db, hab, item.fecha_inicio, item.cantidad_dias) < 1:
            raise HTTPException(
                409, f"Sin disponibilidad para la habitación {hab.id_habitacion} en esas fechas"
            )
        reserva.habitaciones.append(
            m.ReservaHabitacion(
                id_habitacion=hab.id_habitacion,
                fecha_inicio=item.fecha_inicio,
                cantidad_dias=item.cantidad_dias,
                precio_congelado=hab.precio_actual,
            )
        )

    for item in payload.restaurantes:
        get_or_404(db, m.Restaurante, item.id_resto)
        reserva.restaurantes.append(m.ReservaResto(**item.model_dump()))

    for item in payload.circuitos:
        circuito = get_or_404(db, m.Circuito, item.id_circuito)
        if not circuito.activo:
            raise HTTPException(422, f"El circuito {circuito.id_circuito} no está activo")
        reserva.circuitos.append(
            m.ReservaCircuito(
                id_circuito=circuito.id_circuito,
                fecha_recorrido=item.fecha_recorrido,
                cant_personas=item.cant_personas,
                hora_inicio=item.hora_inicio or circuito.hora_inicio,
            )
        )

    for item in payload.eventos:
        evento = get_or_404(db, m.Evento, item.id_evento)
        if evento.requiere_entrada and not item.cant_entradas:
            raise HTTPException(
                422, f"El evento {evento.id_evento} requiere indicar cant_entradas"
            )
        reserva.eventos.append(
            m.ReservaEvento(id_evento=evento.id_evento, cant_entradas=item.cant_entradas)
        )

    db.add(reserva)
    db.commit()
    return _reserva_o_404(db, reserva.id_reserva)


@reservas.post(
    "/{id_reserva}/items",
    response_model=s.ReservaRead,
    summary="Agregar ítems a una reserva activa existente",
)
def agregar_items_reserva(
    id_reserva: int, payload: s.ReservaItemsIn, db: Session = Depends(get_db)
):
    """Agrega habitaciones, restaurantes, circuitos o eventos a una reserva existente."""
    reserva = _reserva_o_404(db, id_reserva)
    if reserva.cancelado:
        raise HTTPException(409, "No se pueden agregar ítems a una reserva cancelada")

    for item in sorted(payload.habitaciones, key=lambda i: i.id_habitacion):
        hab = db.get(m.Habitacion, item.id_habitacion, with_for_update=True)
        if hab is None:
            raise HTTPException(404, f"Habitación con id {item.id_habitacion} no encontrada")
        if not hab.activo or not hab.alojamiento.activo:
            raise HTTPException(422, f"La habitación {hab.id_habitacion} no está habilitada")
        if unidades_libres(db, hab, item.fecha_inicio, item.cantidad_dias) < 1:
            raise HTTPException(
                409, f"Sin disponibilidad para la habitación {hab.id_habitacion} en esas fechas"
            )
        reserva.habitaciones.append(
            m.ReservaHabitacion(
                id_habitacion=hab.id_habitacion,
                fecha_inicio=item.fecha_inicio,
                cantidad_dias=item.cantidad_dias,
                precio_congelado=hab.precio_actual,
            )
        )

    for item in payload.restaurantes:
        get_or_404(db, m.Restaurante, item.id_resto)
        reserva.restaurantes.append(m.ReservaResto(**item.model_dump()))

    for item in payload.circuitos:
        circuito = get_or_404(db, m.Circuito, item.id_circuito)
        if not circuito.activo:
            raise HTTPException(422, f"El circuito {circuito.id_circuito} no está activo")
        reserva.circuitos.append(
            m.ReservaCircuito(
                id_circuito=circuito.id_circuito,
                fecha_recorrido=item.fecha_recorrido,
                cant_personas=item.cant_personas,
                hora_inicio=item.hora_inicio or circuito.hora_inicio,
            )
        )

    for item in payload.eventos:
        evento = get_or_404(db, m.Evento, item.id_evento)
        if evento.requiere_entrada and not item.cant_entradas:
            raise HTTPException(
                422, f"El evento {evento.id_evento} requiere indicar cant_entradas"
            )
        reserva.eventos.append(
            m.ReservaEvento(id_evento=evento.id_evento, cant_entradas=item.cant_entradas)
        )

    db.commit()
    return _reserva_o_404(db, reserva.id_reserva)


@reservas.patch(
    "/{id_reserva}/cancelar", response_model=s.ReservaRead, summary="Cancelar una reserva"
)
def cancelar_reserva(id_reserva: int, db: Session = Depends(get_db)):
    reserva = _reserva_o_404(db, id_reserva)
    if reserva.cancelado:
        raise HTTPException(409, "La reserva ya estaba cancelada")
    reserva.cancelado = True
    db.commit()
    return reserva


@clientes.get(
    "/{item_id}/reservas", response_model=list[s.ReservaRead], summary="Reservas de un cliente"
)
def reservas_de_cliente(
    item_id: int,
    pag: Paginacion = Depends(),
    incluir_canceladas: bool = False,
    db: Session = Depends(get_db),
):
    get_or_404(db, m.Cliente, item_id)
    stmt = _consulta_reservas(item_id, incluir_canceladas)
    return db.scalars(stmt.offset(pag.skip).limit(pag.limit)).all()


# ---------------------------------------------------------------------------
# Autenticación
# ---------------------------------------------------------------------------
auth = APIRouter(prefix="/auth", tags=["Autenticación"])


@auth.post("/login", response_model=s.ClienteLogin, summary="Iniciar sesión con email y contraseña")
def login(payload: s.LoginRequest, db: Session = Depends(get_db)):
    """Busca el email en EMAIL (JOIN con CLIENTE) y compara el hash SHA-256.

    Si coincide y activo == 1, devuelve código 200 con todos los datos del cliente.
    Si no existe el email o no coincide el hash, devuelve 401 con 'Credenciales inválidas'.
    """
    email_clean = payload.email.strip().lower()

    stmt = (
        select(m.Cliente, m.Email.email)
        .join(m.Email, m.Email.id_cliente == m.Cliente.id_cliente)
        .where(func.lower(m.Email.email) == email_clean)
        .options(*_carga_cliente_detalle)
    )
    resultado = db.execute(stmt).first()
    if not resultado:
        raise HTTPException(status_code=401, detail="Credenciales inválidas")

    cliente, email_encontrado = resultado
    if not cliente.activo or not verify_password(payload.password, cliente.password_hash):
        raise HTTPException(status_code=401, detail="Credenciales inválidas")

    datos = s.ClienteDetalle.model_validate(cliente).model_dump()
    return s.ClienteLogin(**datos, email=email_encontrado)


@auth.post(
    "/register", response_model=s.ClienteDetalle, status_code=201, summary="Registrar un cliente (alias)"
)
def registrar_cliente_auth(payload: s.ClienteCreate, db: Session = Depends(get_db)):
    """Alias de POST /clientes para facilitar la integración desde el frontend."""
    return registrar_cliente(payload, db)


# ---------------------------------------------------------------------------
# Consultas SQL nativas (defensa de Bases de Datos)
# ---------------------------------------------------------------------------
consultas = APIRouter(prefix="/consultas", tags=["Consultas"])


@consultas.get(
    "/agenda-eventos",
    response_model=list[s.ConsultaAgendaEventoRead],
    summary="Agenda de eventos por localidad y rango de fechas",
)
def consulta_agenda_eventos(
    localidad: str = Query(..., min_length=1, description="Nombre exacto de la localidad"),
    fecha_desde: date = Query(..., description="Fecha inicial del rango (YYYY-MM-DD)"),
    fecha_hasta: date = Query(..., description="Fecha final del rango (YYYY-MM-DD)"),
    db: Session = Depends(get_db),
):
    sql = text(
        f"""
        SELECT
            e.nombre_evento,
            l.nombre_localidad,
            te.nombre_tipo AS tipo_evento,
            e.fecha_inicio,
            e.precio
        FROM {tn('EVENTO')} e
        INNER JOIN {tn('LOCALIDAD')} l ON e.id_localidad = l.id_localidad
        INNER JOIN {tn('TIPO_EVENTO')} te ON e.id_tipo_evento = te.id_tipo_evento
        WHERE l.nombre_localidad = :localidad
          AND DATE(e.fecha_inicio) BETWEEN :fecha_desde AND :fecha_hasta
        ORDER BY e.fecha_inicio ASC
        """
    )
    rows = (
        db.execute(
            sql,
            {
                "localidad": localidad.strip(),
                "fecha_desde": fecha_desde,
                "fecha_hasta": fecha_hasta,
            },
        )
        .mappings()
        .all()
    )
    return [dict(r) for r in rows]


@consultas.get(
    "/restaurantes-comentados",
    response_model=list[s.ConsultaRestauranteComentadoRead],
    summary="Restaurantes con 2 o más comentarios y promedio de estrellas",
)
def consulta_restaurantes_comentados(db: Session = Depends(get_db)):
    sql = text(
        f"""
        SELECT
            r.nombre_resto,
            COUNT(cr.id_comentario) AS cantidad_comentarios,
            ROUND(AVG(cr.cant_estrellas), 2) AS promedio_estrellas
        FROM {tn('RESTAURANTE')} r
        INNER JOIN {tn('COMENTARIO_RESTO')} cr ON r.id_resto = cr.id_resto
        GROUP BY r.id_resto, r.nombre_resto
        HAVING COUNT(cr.id_comentario) >= 2
        ORDER BY promedio_estrellas DESC, r.nombre_resto ASC
        """
    )
    rows = db.execute(sql).mappings().all()
    return [dict(r) for r in rows]


@consultas.get(
    "/eventos-patrocinadores",
    response_model=list[s.ConsultaEventoPatrocinadoresRead],
    summary="Cantidad de patrocinadores por evento en un mes (y año opcional)",
)
def consulta_eventos_patrocinadores(
    mes: int = Query(..., ge=1, le=12, description="Mes (1 a 12)"),
    anio: Optional[int] = Query(None, ge=1, le=9999, description="Año opcional"),
    db: Session = Depends(get_db),
):
    filtro_anio = " AND YEAR(e.fecha_inicio) = :anio" if anio is not None else ""
    sql = text(
        f"""
        SELECT
            e.nombre_evento,
            e.fecha_inicio,
            COUNT(et.id_sponsor) AS cantidad_patrocinadores
        FROM {tn('EVENTO')} e
        LEFT JOIN {tn('EVENTO_TIENE')} et ON e.id_evento = et.id_evento
        WHERE MONTH(e.fecha_inicio) = :mes{filtro_anio}
        GROUP BY e.id_evento, e.nombre_evento, e.fecha_inicio
        ORDER BY e.fecha_inicio ASC
        """
    )
    params: dict[str, Any] = {"mes": mes}
    if anio is not None:
        params["anio"] = anio
    rows = db.execute(sql, params).mappings().all()
    return [dict(r) for r in rows]


@consultas.get(
    "/circuito-lugares/{id_circuito}",
    response_model=list[s.ConsultaCircuitoLugarRead],
    summary="Lugares turísticos de un circuito",
)
def consulta_circuito_lugares(id_circuito: int, db: Session = Depends(get_db)):
    sql = text(
        f"""
        SELECT
            c.nombre AS nombre_circuito,
            lt.nombre_lugar,
            lt.direccion,
            lt.horario
        FROM {tn('CIRCUITO')} c
        INNER JOIN {tn('CIRCUITO_TIENE')} ct ON c.id_circuito = ct.id_circuito
        INNER JOIN {tn('LUGAR_TURISTICO')} lt ON ct.id_lugar_turistico = lt.id_lugar_turistico
        WHERE c.id_circuito = :id_circuito
        ORDER BY lt.nombre_lugar ASC
        """
    )
    rows = db.execute(sql, {"id_circuito": id_circuito}).mappings().all()
    return [dict(r) for r in rows]


@consultas.get(
    "/importe-reservas-habitacion",
    response_model=list[s.ConsultaImporteReservaHabitacionRead],
    summary="Importe de reservas activas de habitaciones por mes (y año opcional)",
)
def consulta_importe_reservas_habitacion(
    mes: int = Query(..., ge=1, le=12, description="Mes (1 a 12)"),
    anio: Optional[int] = Query(None, ge=1, le=9999, description="Año opcional"),
    db: Session = Depends(get_db),
):
    filtro_anio = " AND YEAR(rh.fecha_inicio) = :anio" if anio is not None else ""
    sql = text(
        f"""
        SELECT
            r.id_reserva,
            c.nombre,
            c.apellido,
            h.nombre_habitacion,
            rh.fecha_inicio,
            rh.cantidad_dias AS cantidad_noches,
            rh.precio_congelado,
            (rh.cantidad_dias * rh.precio_congelado) AS importe
        FROM {tn('RESERVA')} r
        INNER JOIN {tn('CLIENTE')} c ON r.id_cliente = c.id_cliente
        INNER JOIN {tn('RESERVA_HABITACION')} rh
            ON r.id_reserva = rh.id_reserva AND r.id_cliente = rh.id_cliente
        INNER JOIN {tn('HABITACION')} h ON rh.id_habitacion = h.id_habitacion
        WHERE r.cancelado = 0
          AND MONTH(rh.fecha_inicio) = :mes{filtro_anio}
        ORDER BY importe DESC
        """
    )
    params: dict[str, Any] = {"mes": mes}
    if anio is not None:
        params["anio"] = anio
    rows = db.execute(sql, params).mappings().all()
    return [dict(r) for r in rows]


# ---------------------------------------------------------------------------
# Registro de routers (después de declarar todas sus rutas)
# ---------------------------------------------------------------------------
for _r in (
    auth,
    consultas,
    *catalogos,
    alojamientos,
    habitaciones,
    clientes,
    *contacto,
    restaurantes,
    lugares,
    actividades,
    circuitos,
    eventos,
    *imagenes,
    *comentarios,
    reservas,
):
    app.include_router(_r)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=int(os.getenv("PORT", "8000")))
