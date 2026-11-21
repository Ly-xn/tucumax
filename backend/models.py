"""Modelos SQLAlchemy mapeados 1:1 contra el esquema TucuMax existente.

La API NO crea ni altera tablas: trabaja sobre la base ya creada con
`tucumax_create.sql`.
"""
from datetime import date, datetime, time
from decimal import Decimal
from typing import Optional

from sqlalchemy import (
    Column,
    ForeignKey,
    ForeignKeyConstraint,
    Integer,
    Numeric,
    String,
    Table,
    func,
    select,
    text,
)
from sqlalchemy.orm import Mapped, column_property, mapped_column, relationship

from database import Base
from database import table_name as tn

# Tipos reutilizables que replican el DDL.
DINERO = Numeric(10, 2)
LATITUD = Numeric(10, 8)
LONGITUD = Numeric(11, 8)


def _fk(table: str, column: str) -> ForeignKey:
    return ForeignKey(f"{tn(table)}.{column}")


def _tabla_intermedia(name: str, left: tuple[str, str], right: tuple[str, str]) -> Table:
    """Tabla N:M pura (sólo dos FKs que forman la PK)."""
    return Table(
        tn(name),
        Base.metadata,
        Column(left[1], Integer, _fk(*left), primary_key=True),
        Column(right[1], Integer, _fk(*right), primary_key=True),
    )


# ---------------------------------------------------------------------------
# Tablas intermedias N:M
# ---------------------------------------------------------------------------
alojamiento_posee = _tabla_intermedia(
    "ALOJAMIENTO_POSEE", ("ALOJAMIENTO", "id_alojamiento"), ("SERVICIO", "id_servicio")
)
habitacion_incluye = _tabla_intermedia(
    "HABITACION_INCLUYE", ("HABITACION", "id_habitacion"), ("SERVICIO", "id_servicio")
)
resto_incluye = _tabla_intermedia(
    "RESTO_INCLUYE", ("RESTAURANTE", "id_resto"), ("CARACTERISTICA_RESTO", "id_caract")
)
resto_tiene = _tabla_intermedia(
    "RESTO_TIENE", ("RESTAURANTE", "id_resto"), ("TIPO_COMIDA", "id_tipo_comida")
)
circuito_tiene = _tabla_intermedia(
    "CIRCUITO_TIENE", ("LUGAR_TURISTICO", "id_lugar_turistico"), ("CIRCUITO", "id_circuito")
)
evento_tiene = _tabla_intermedia(
    "EVENTO_TIENE", ("EVENTO", "id_evento"), ("SPONSOR", "id_sponsor")
)


# ---------------------------------------------------------------------------
# Alojamientos
# ---------------------------------------------------------------------------
class TipoAlojamiento(Base):
    __tablename__ = tn("TIPO_ALOJAMIENTO")

    id_tipo_alojamiento: Mapped[int] = mapped_column(primary_key=True)
    nombre_tipo: Mapped[str] = mapped_column(String(45))

    alojamientos: Mapped[list["Alojamiento"]] = relationship(back_populates="tipo", passive_deletes="all")


class Servicio(Base):
    __tablename__ = tn("SERVICIO")

    id_servicio: Mapped[int] = mapped_column(primary_key=True)
    nombre_servicio: Mapped[str] = mapped_column(String(45))


class Alojamiento(Base):
    __tablename__ = tn("ALOJAMIENTO")

    id_alojamiento: Mapped[int] = mapped_column(primary_key=True)
    nombre_alojamiento: Mapped[str] = mapped_column(String(45))
    direccion: Mapped[str] = mapped_column(String(45))
    categoria_estrella: Mapped[str] = mapped_column(String(45))
    activo: Mapped[bool] = mapped_column(server_default=text("1"))
    id_tipo_alojamiento: Mapped[int] = mapped_column(
        _fk("TIPO_ALOJAMIENTO", "id_tipo_alojamiento")
    )
    check_in: Mapped[time]
    check_out: Mapped[time]
    horario_atencion: Mapped[str] = mapped_column(String(50))

    tipo: Mapped[TipoAlojamiento] = relationship(back_populates="alojamientos")
    habitaciones: Mapped[list["Habitacion"]] = relationship(
        back_populates="alojamiento", passive_deletes="all", order_by="Habitacion.id_habitacion"
    )
    imagenes: Mapped[list["ImgAlojamiento"]] = relationship(
        back_populates="alojamiento", passive_deletes="all", order_by="ImgAlojamiento.id_img"
    )
    comentarios: Mapped[list["ComentarioHotel"]] = relationship(back_populates="alojamiento", passive_deletes="all")
    servicios: Mapped[list[Servicio]] = relationship(
        secondary=alojamiento_posee, order_by=Servicio.id_servicio
    )


class Habitacion(Base):
    __tablename__ = tn("HABITACION")

    id_habitacion: Mapped[int] = mapped_column(primary_key=True)
    nombre_habitacion: Mapped[str] = mapped_column(String(45))
    descripcion: Mapped[str] = mapped_column(String(45))
    precio_actual: Mapped[Decimal] = mapped_column(DINERO)
    stock: Mapped[int]
    activo: Mapped[bool]
    id_alojamiento: Mapped[int] = mapped_column(_fk("ALOJAMIENTO", "id_alojamiento"))

    alojamiento: Mapped[Alojamiento] = relationship(back_populates="habitaciones")
    servicios: Mapped[list[Servicio]] = relationship(
        secondary=habitacion_incluye, order_by=Servicio.id_servicio
    )


class ImgAlojamiento(Base):
    __tablename__ = tn("IMG_ALOJAMIENTO")

    id_img: Mapped[int] = mapped_column(primary_key=True)
    url_img: Mapped[str] = mapped_column(String(2048))
    descripcion: Mapped[str] = mapped_column(String(45))
    tipo_img: Mapped[str] = mapped_column(String(45))
    id_alojamiento: Mapped[int] = mapped_column(_fk("ALOJAMIENTO", "id_alojamiento"))

    alojamiento: Mapped[Alojamiento] = relationship(back_populates="imagenes")


# ---------------------------------------------------------------------------
# Clientes
# ---------------------------------------------------------------------------
class Cliente(Base):
    __tablename__ = tn("CLIENTE")

    id_cliente: Mapped[int] = mapped_column(primary_key=True)
    nombre: Mapped[str] = mapped_column(String(45))
    apellido: Mapped[str] = mapped_column(String(45))
    dni_pasaporte: Mapped[str] = mapped_column(String(30), unique=True, nullable=False)
    nacionalidad: Mapped[str] = mapped_column(
        String(60), server_default=text("'Argentina'"), default="Argentina", nullable=False
    )
    fecha_nacimiento: Mapped[date]
    genero: Mapped[str] = mapped_column(String(45))
    activo: Mapped[bool] = mapped_column(server_default=text("1"))
    # SHA-256 en hex (compatible con SHA2('...', 256) de MySQL).
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)

    telefonos: Mapped[list["Telefono"]] = relationship(back_populates="cliente", passive_deletes="all")
    emails: Mapped[list["Email"]] = relationship(back_populates="cliente", passive_deletes="all")
    medios_pago: Mapped[list["MedioPago"]] = relationship(back_populates="cliente", passive_deletes="all")
    reservas: Mapped[list["Reserva"]] = relationship(back_populates="cliente", passive_deletes="all")


class MedioPago(Base):
    __tablename__ = tn("MEDIO_PAGO")

    id_medio: Mapped[int] = mapped_column(primary_key=True)
    nombre_metodo: Mapped[str] = mapped_column(String(45))
    id_cliente: Mapped[int] = mapped_column(_fk("CLIENTE", "id_cliente"))

    cliente: Mapped[Cliente] = relationship(back_populates="medios_pago")


class Telefono(Base):
    __tablename__ = tn("TELEFONOS")

    id_telefono: Mapped[int] = mapped_column(primary_key=True)
    nro_telefono: Mapped[str] = mapped_column(String(45))
    id_cliente: Mapped[int] = mapped_column(_fk("CLIENTE", "id_cliente"))

    cliente: Mapped[Cliente] = relationship(back_populates="telefonos")


class Email(Base):
    __tablename__ = tn("EMAIL")

    id_email: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(45))
    id_cliente: Mapped[int] = mapped_column(_fk("CLIENTE", "id_cliente"))

    cliente: Mapped[Cliente] = relationship(back_populates="emails")


# ---------------------------------------------------------------------------
# Restaurantes
# ---------------------------------------------------------------------------
class TipoComida(Base):
    __tablename__ = tn("TIPO_COMIDA")

    id_tipo_comida: Mapped[int] = mapped_column(primary_key=True)
    nombre: Mapped[str] = mapped_column(String(45))


class CaracteristicaResto(Base):
    __tablename__ = tn("CARACTERISTICA_RESTO")

    id_caract: Mapped[int] = mapped_column(primary_key=True)
    nombre_caract: Mapped[str] = mapped_column(String(45))
    rango_precio: Mapped[str] = mapped_column(String(45))


class Restaurante(Base):
    __tablename__ = tn("RESTAURANTE")

    id_resto: Mapped[int] = mapped_column(primary_key=True)
    nombre_resto: Mapped[str] = mapped_column(String(45))
    direccion: Mapped[str] = mapped_column(String(45))
    horario_atencion: Mapped[str] = mapped_column(String(50))
    pagina_web: Mapped[Optional[str]] = mapped_column(String(255))
    descripcion: Mapped[str] = mapped_column(String(45))
    telefono: Mapped[str] = mapped_column(String(45))
    email: Mapped[str] = mapped_column(String(45))

    imagenes: Mapped[list["ImgResto"]] = relationship(
        back_populates="restaurante", passive_deletes="all", order_by="ImgResto.id_img"
    )
    tipos_comida: Mapped[list[TipoComida]] = relationship(
        secondary=resto_tiene, order_by=TipoComida.id_tipo_comida
    )
    caracteristicas: Mapped[list[CaracteristicaResto]] = relationship(
        secondary=resto_incluye, order_by=CaracteristicaResto.id_caract
    )


class ImgResto(Base):
    __tablename__ = tn("IMG_RESTO")

    id_img: Mapped[int] = mapped_column(primary_key=True)
    url_img: Mapped[str] = mapped_column(String(2048))
    descripcion: Mapped[str] = mapped_column(String(45))
    id_resto: Mapped[int] = mapped_column(_fk("RESTAURANTE", "id_resto"))

    restaurante: Mapped[Restaurante] = relationship(back_populates="imagenes")


# ---------------------------------------------------------------------------
# Lugares turísticos y circuitos
# ---------------------------------------------------------------------------
class LugarTuristico(Base):
    __tablename__ = tn("LUGAR_TURISTICO")

    id_lugar_turistico: Mapped[int] = mapped_column(primary_key=True)
    nombre_lugar: Mapped[str] = mapped_column(String(45))
    descripcion: Mapped[str] = mapped_column(String(45))
    horario: Mapped[str] = mapped_column(String(45))
    direccion: Mapped[str] = mapped_column(String(45))
    latitud: Mapped[Decimal] = mapped_column(LATITUD)
    longitud: Mapped[Decimal] = mapped_column(LONGITUD)

    actividades: Mapped[list["Actividad"]] = relationship(
        back_populates="lugar", passive_deletes="all", order_by="Actividad.id_actividad"
    )
    imagenes: Mapped[list["ImgTuristico"]] = relationship(
        back_populates="lugar", passive_deletes="all", order_by="ImgTuristico.id_img"
    )
    circuitos: Mapped[list["Circuito"]] = relationship(
        secondary=circuito_tiene, back_populates="lugares"
    )


class Circuito(Base):
    __tablename__ = tn("CIRCUITO")

    id_circuito: Mapped[int] = mapped_column(primary_key=True)
    nombre: Mapped[str] = mapped_column(String(45))
    descripcion: Mapped[str] = mapped_column(String(45))
    precio_base: Mapped[Decimal] = mapped_column(DINERO)
    hora_inicio: Mapped[time]
    fecha_inicio: Mapped[date]
    activo: Mapped[bool] = mapped_column(server_default=text("1"))

    lugares: Mapped[list[LugarTuristico]] = relationship(
        secondary=circuito_tiene,
        back_populates="circuitos",
        order_by=LugarTuristico.id_lugar_turistico,
    )


class Actividad(Base):
    __tablename__ = tn("ACTIVIDAD")

    id_actividad: Mapped[int] = mapped_column(primary_key=True)
    nombre_actividad: Mapped[str] = mapped_column(String(45))
    descripcion: Mapped[str] = mapped_column(String(45))
    requiere_entrada: Mapped[bool]
    precio: Mapped[Decimal] = mapped_column(DINERO)
    id_lugar_turistico: Mapped[int] = mapped_column(
        _fk("LUGAR_TURISTICO", "id_lugar_turistico")
    )

    lugar: Mapped[LugarTuristico] = relationship(back_populates="actividades")


class ImgTuristico(Base):
    __tablename__ = tn("IMG_TURISTICO")

    id_img: Mapped[int] = mapped_column(primary_key=True)
    url_img: Mapped[str] = mapped_column(String(2048))
    descripcion: Mapped[str] = mapped_column(String(45))
    id_lugar_turistico: Mapped[int] = mapped_column(
        _fk("LUGAR_TURISTICO", "id_lugar_turistico")
    )

    lugar: Mapped[LugarTuristico] = relationship(back_populates="imagenes")


# ---------------------------------------------------------------------------
# Eventos
# ---------------------------------------------------------------------------
class Localidad(Base):
    __tablename__ = tn("LOCALIDAD")

    id_localidad: Mapped[int] = mapped_column(primary_key=True)
    nombre_localidad: Mapped[str] = mapped_column(String(45))
    descripcion: Mapped[str] = mapped_column(String(45))


class TipoEvento(Base):
    __tablename__ = tn("TIPO_EVENTO")

    id_tipo_evento: Mapped[int] = mapped_column(primary_key=True)
    nombre_tipo: Mapped[str] = mapped_column(String(45))


class Sponsor(Base):
    __tablename__ = tn("SPONSOR")

    id_sponsor: Mapped[int] = mapped_column(primary_key=True)
    nombre_sponsor: Mapped[str] = mapped_column(String(45))


class Evento(Base):
    __tablename__ = tn("EVENTO")

    id_evento: Mapped[int] = mapped_column(primary_key=True)
    precio: Mapped[Decimal] = mapped_column(DINERO)
    nombre_evento: Mapped[str] = mapped_column(String(45))
    descripcion: Mapped[str] = mapped_column(String(45))
    requiere_entrada: Mapped[bool]
    fecha_fin: Mapped[datetime]
    fecha_inicio: Mapped[datetime]
    latitud: Mapped[Decimal] = mapped_column(LATITUD)
    longitud: Mapped[Decimal] = mapped_column(LONGITUD)
    id_localidad: Mapped[int] = mapped_column(_fk("LOCALIDAD", "id_localidad"))
    id_tipo_evento: Mapped[int] = mapped_column(_fk("TIPO_EVENTO", "id_tipo_evento"))

    localidad: Mapped[Localidad] = relationship(lazy="joined")
    tipo: Mapped[TipoEvento] = relationship(lazy="joined")
    imagenes: Mapped[list["ImgEvento"]] = relationship(
        back_populates="evento", passive_deletes="all", order_by="ImgEvento.id_img"
    )
    sponsors: Mapped[list[Sponsor]] = relationship(
        secondary=evento_tiene, order_by=Sponsor.id_sponsor
    )


class ImgEvento(Base):
    __tablename__ = tn("IMG_EVENTO")

    id_img: Mapped[int] = mapped_column(primary_key=True)
    url_img: Mapped[str] = mapped_column(String(2048))
    descripcion: Mapped[str] = mapped_column(String(45))
    id_evento: Mapped[int] = mapped_column(_fk("EVENTO", "id_evento"))

    evento: Mapped[Evento] = relationship(back_populates="imagenes")


# ---------------------------------------------------------------------------
# Comentarios (las 4 tablas comparten estructura)
# ---------------------------------------------------------------------------
class ComentarioHotel(Base):
    __tablename__ = tn("COMENTARIO_HOTEL")

    id_comentario: Mapped[int] = mapped_column(primary_key=True)
    descripcion: Mapped[str] = mapped_column(String(45))
    cant_likes: Mapped[int]
    cant_estrellas: Mapped[int]
    id_alojamiento: Mapped[int] = mapped_column(_fk("ALOJAMIENTO", "id_alojamiento"))
    fecha_publicacion: Mapped[datetime] = mapped_column(server_default=text("CURRENT_TIMESTAMP"))
    id_cliente: Mapped[int] = mapped_column(_fk("CLIENTE", "id_cliente"))

    alojamiento: Mapped[Alojamiento] = relationship(back_populates="comentarios")
    cliente: Mapped[Cliente] = relationship(lazy="joined")


class ComentarioResto(Base):
    __tablename__ = tn("COMENTARIO_RESTO")

    id_comentario: Mapped[int] = mapped_column(primary_key=True)
    descripcion: Mapped[str] = mapped_column(String(45))
    cant_likes: Mapped[int]
    cant_estrellas: Mapped[int]
    id_resto: Mapped[int] = mapped_column(_fk("RESTAURANTE", "id_resto"))
    fecha_publicacion: Mapped[datetime] = mapped_column(server_default=text("CURRENT_TIMESTAMP"))
    id_cliente: Mapped[int] = mapped_column(_fk("CLIENTE", "id_cliente"))

    cliente: Mapped[Cliente] = relationship(lazy="joined")


class ComentarioTuristico(Base):
    __tablename__ = tn("COMENTARIO_TURISTICO")

    id_comentario: Mapped[int] = mapped_column(primary_key=True)
    descripcion: Mapped[str] = mapped_column(String(45))
    cant_likes: Mapped[int]
    cant_estrellas: Mapped[int]
    fecha_publicacion: Mapped[datetime] = mapped_column(server_default=text("CURRENT_TIMESTAMP"))
    id_lugar_turistico: Mapped[int] = mapped_column(
        _fk("LUGAR_TURISTICO", "id_lugar_turistico")
    )
    id_cliente: Mapped[int] = mapped_column(_fk("CLIENTE", "id_cliente"))

    cliente: Mapped[Cliente] = relationship(lazy="joined")


class ComentarioEvento(Base):
    __tablename__ = tn("COMENTARIO_EVENTO")

    id_comentario: Mapped[int] = mapped_column(primary_key=True)
    descripcion: Mapped[str] = mapped_column(String(45))
    cant_likes: Mapped[int]
    cant_estrellas: Mapped[int]
    fecha_publicacion: Mapped[datetime] = mapped_column(server_default=text("CURRENT_TIMESTAMP"))
    id_evento: Mapped[int] = mapped_column(_fk("EVENTO", "id_evento"))
    id_cliente: Mapped[int] = mapped_column(_fk("CLIENTE", "id_cliente"))

    cliente: Mapped[Cliente] = relationship(lazy="joined")


# ---------------------------------------------------------------------------
# Reservas (PK compuesta id_reserva + id_cliente)
# ---------------------------------------------------------------------------
def _fk_reserva() -> ForeignKeyConstraint:
    return ForeignKeyConstraint(
        ["id_reserva", "id_cliente"],
        [f"{tn('RESERVA')}.id_reserva", f"{tn('RESERVA')}.id_cliente"],
    )


class Reserva(Base):
    __tablename__ = tn("RESERVA")

    # autoincrement=True explícito: SQLAlchemy no lo asume en PKs compuestas.
    id_reserva: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    id_cliente: Mapped[int] = mapped_column(
        _fk("CLIENTE", "id_cliente"), primary_key=True, autoincrement=False
    )
    cancelado: Mapped[bool] = mapped_column(server_default=text("0"))

    cliente: Mapped[Cliente] = relationship(back_populates="reservas")
    habitaciones: Mapped[list["ReservaHabitacion"]] = relationship(
        back_populates="reserva", cascade="all, delete-orphan"
    )
    restaurantes: Mapped[list["ReservaResto"]] = relationship(
        back_populates="reserva", cascade="all, delete-orphan"
    )
    circuitos: Mapped[list["ReservaCircuito"]] = relationship(
        back_populates="reserva", cascade="all, delete-orphan"
    )
    eventos: Mapped[list["ReservaEvento"]] = relationship(
        back_populates="reserva", cascade="all, delete-orphan"
    )


class ReservaHabitacion(Base):
    __tablename__ = tn("RESERVA_HABITACION")
    __table_args__ = (_fk_reserva(),)

    id_reserva: Mapped[int] = mapped_column(primary_key=True, autoincrement=False)
    id_cliente: Mapped[int] = mapped_column(primary_key=True, autoincrement=False)
    id_habitacion: Mapped[int] = mapped_column(
        _fk("HABITACION", "id_habitacion"), primary_key=True, autoincrement=False
    )
    fecha_inicio: Mapped[date]
    cantidad_dias: Mapped[int]
    precio_congelado: Mapped[Decimal] = mapped_column(DINERO)

    reserva: Mapped[Reserva] = relationship(back_populates="habitaciones")
    habitacion: Mapped[Habitacion] = relationship()


class ReservaResto(Base):
    __tablename__ = tn("RESERVA_RESTO")
    __table_args__ = (_fk_reserva(),)

    id_resto: Mapped[int] = mapped_column(
        _fk("RESTAURANTE", "id_resto"), primary_key=True, autoincrement=False
    )
    id_reserva: Mapped[int] = mapped_column(primary_key=True, autoincrement=False)
    id_cliente: Mapped[int] = mapped_column(primary_key=True, autoincrement=False)
    cant_personas: Mapped[int]
    fecha_reserva: Mapped[date]
    hora_reserva: Mapped[time]

    reserva: Mapped[Reserva] = relationship(back_populates="restaurantes")
    restaurante: Mapped[Restaurante] = relationship()


class ReservaCircuito(Base):
    __tablename__ = tn("RESERVA_CIRCUITO")
    __table_args__ = (_fk_reserva(),)

    id_reserva: Mapped[int] = mapped_column(primary_key=True, autoincrement=False)
    id_cliente: Mapped[int] = mapped_column(primary_key=True, autoincrement=False)
    id_circuito: Mapped[int] = mapped_column(
        _fk("CIRCUITO", "id_circuito"), primary_key=True, autoincrement=False
    )
    hora_inicio: Mapped[time]
    fecha_recorrido: Mapped[date]
    cant_personas: Mapped[int]

    reserva: Mapped[Reserva] = relationship(back_populates="circuitos")
    circuito: Mapped[Circuito] = relationship()


class ReservaEvento(Base):
    __tablename__ = tn("RESERVA_EVENTO")
    __table_args__ = (_fk_reserva(),)

    id_reserva: Mapped[int] = mapped_column(primary_key=True, autoincrement=False)
    id_cliente: Mapped[int] = mapped_column(primary_key=True, autoincrement=False)
    id_evento: Mapped[int] = mapped_column(
        _fk("EVENTO", "id_evento"), primary_key=True, autoincrement=False
    )
    cant_entradas: Mapped[Optional[int]]

    reserva: Mapped[Reserva] = relationship(back_populates="eventos")
    evento: Mapped[Evento] = relationship()


# ---------------------------------------------------------------------------
# Campos calculados de sólo lectura (subconsultas correlacionadas).
# Útiles para las "cards" del frontend: puntaje promedio, reseñas y precio.
# ---------------------------------------------------------------------------
def _promedio_estrellas(comentario, fk_col, pk_col):
    return column_property(
        select(func.round(func.avg(comentario.cant_estrellas), 2))
        .where(fk_col == pk_col)
        .correlate_except(comentario)
        .scalar_subquery()
    )


def _cantidad_resenas(comentario, fk_col, pk_col):
    return column_property(
        select(func.count())
        .select_from(comentario)
        .where(fk_col == pk_col)
        .correlate_except(comentario)
        .scalar_subquery()
    )


Alojamiento.rating = _promedio_estrellas(
    ComentarioHotel, ComentarioHotel.id_alojamiento, Alojamiento.id_alojamiento
)
Alojamiento.cantidad_resenas = _cantidad_resenas(
    ComentarioHotel, ComentarioHotel.id_alojamiento, Alojamiento.id_alojamiento
)
Alojamiento.precio_desde = column_property(
    select(func.min(Habitacion.precio_actual))
    .where(
        Habitacion.id_alojamiento == Alojamiento.id_alojamiento,
        Habitacion.activo.is_(True),
    )
    .correlate_except(Habitacion)
    .scalar_subquery()
)

Restaurante.rating = _promedio_estrellas(
    ComentarioResto, ComentarioResto.id_resto, Restaurante.id_resto
)
Restaurante.cantidad_resenas = _cantidad_resenas(
    ComentarioResto, ComentarioResto.id_resto, Restaurante.id_resto
)

LugarTuristico.rating = _promedio_estrellas(
    ComentarioTuristico,
    ComentarioTuristico.id_lugar_turistico,
    LugarTuristico.id_lugar_turistico,
)
LugarTuristico.cantidad_resenas = _cantidad_resenas(
    ComentarioTuristico,
    ComentarioTuristico.id_lugar_turistico,
    LugarTuristico.id_lugar_turistico,
)

Evento.rating = _promedio_estrellas(
    ComentarioEvento, ComentarioEvento.id_evento, Evento.id_evento
)
Evento.cantidad_resenas = _cantidad_resenas(
    ComentarioEvento, ComentarioEvento.id_evento, Evento.id_evento
)
