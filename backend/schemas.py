"""Esquemas Pydantic v2: validación de entrada y forma de las respuestas.

Convención por entidad:
    XxxBase    -> campos comunes (con las restricciones del DDL)
    XxxCreate  -> body de POST
    XxxUpdate  -> body de PATCH (todo opcional, sólo se aplica lo enviado)
    XxxRead    -> respuesta (incluye el id y relaciones útiles para el frontend)
"""
from datetime import date, datetime, time, timedelta
from decimal import Decimal
from typing import Annotated, Optional

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    PastDate,
    PlainSerializer,
    StringConstraints,
    computed_field,
    model_validator,
)


# ---------------------------------------------------------------------------
# Tipos reutilizables (reflejan VARCHAR(n), DECIMAL(p,s), etc. del esquema)
# ---------------------------------------------------------------------------
def _texto(max_len: int):
    return Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=max_len)
    ]


def _max_len(max_len: int) -> AfterValidator:
    def check(value: str) -> str:
        if len(value) > max_len:
            raise ValueError(f"Debe tener como máximo {max_len} caracteres")
        return value

    return AfterValidator(check)


Texto30 = _texto(30)
Texto45 = _texto(45)
Texto50 = _texto(50)
Texto60 = _texto(60)
Texto255 = _texto(255)
Texto1000 = _texto(1000)
UrlImagen = _texto(2048)
Email45 = Annotated[EmailStr, _max_len(45)]

# DECIMAL se serializa como número JSON (Pydantic por defecto lo manda como string).
_como_float = PlainSerializer(float, return_type=float, when_used="json")
Dinero = Annotated[Decimal, Field(ge=0, max_digits=10, decimal_places=2), _como_float]
Latitud = Annotated[
    Decimal, Field(ge=-90, le=90, max_digits=10, decimal_places=8), _como_float
]
Longitud = Annotated[
    Decimal, Field(ge=-180, le=180, max_digits=11, decimal_places=8), _como_float
]

Id = Annotated[int, Field(ge=1)]
Estrellas = Annotated[int, Field(ge=1, le=5)]
EnteroNoNegativo = Annotated[int, Field(ge=0)]
EnteroPositivo = Annotated[int, Field(ge=1)]


class Schema(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class IdsPayload(BaseModel):
    """Body para reemplazar por completo una relación N:M."""

    ids: list[Id] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Catálogos simples
# ---------------------------------------------------------------------------
class TipoAlojamientoBase(Schema):
    nombre_tipo: Texto45


class TipoAlojamientoCreate(TipoAlojamientoBase):
    pass


class TipoAlojamientoUpdate(Schema):
    nombre_tipo: Optional[Texto45] = None


class TipoAlojamientoRead(TipoAlojamientoBase):
    id_tipo_alojamiento: int


class ServicioBase(Schema):
    nombre_servicio: Texto45


class ServicioCreate(ServicioBase):
    pass


class ServicioUpdate(Schema):
    nombre_servicio: Optional[Texto45] = None


class ServicioRead(ServicioBase):
    id_servicio: int


class TipoComidaBase(Schema):
    nombre: Texto45


class TipoComidaCreate(TipoComidaBase):
    pass


class TipoComidaUpdate(Schema):
    nombre: Optional[Texto45] = None


class TipoComidaRead(TipoComidaBase):
    id_tipo_comida: int


class CaracteristicaRestoBase(Schema):
    nombre_caract: Texto45
    rango_precio: Texto45


class CaracteristicaRestoCreate(CaracteristicaRestoBase):
    pass


class CaracteristicaRestoUpdate(Schema):
    nombre_caract: Optional[Texto45] = None
    rango_precio: Optional[Texto45] = None


class CaracteristicaRestoRead(CaracteristicaRestoBase):
    id_caract: int


class LocalidadBase(Schema):
    nombre_localidad: Texto45
    descripcion: Texto45


class LocalidadCreate(LocalidadBase):
    pass


class LocalidadUpdate(Schema):
    nombre_localidad: Optional[Texto45] = None
    descripcion: Optional[Texto45] = None


class LocalidadRead(LocalidadBase):
    id_localidad: int


class TipoEventoBase(Schema):
    nombre_tipo: Texto45


class TipoEventoCreate(TipoEventoBase):
    pass


class TipoEventoUpdate(Schema):
    nombre_tipo: Optional[Texto45] = None


class TipoEventoRead(TipoEventoBase):
    id_tipo_evento: int


class SponsorBase(Schema):
    nombre_sponsor: Texto45


class SponsorCreate(SponsorBase):
    pass


class SponsorUpdate(Schema):
    nombre_sponsor: Optional[Texto45] = None


class SponsorRead(SponsorBase):
    id_sponsor: int


# ---------------------------------------------------------------------------
# Imágenes
# ---------------------------------------------------------------------------
class ImgAlojamientoBase(Schema):
    url_img: UrlImagen
    descripcion: Texto45
    tipo_img: Texto45
    id_alojamiento: Id


class ImgAlojamientoCreate(ImgAlojamientoBase):
    pass


class ImgAlojamientoUpdate(Schema):
    url_img: Optional[UrlImagen] = None
    descripcion: Optional[Texto45] = None
    tipo_img: Optional[Texto45] = None
    id_alojamiento: Optional[Id] = None


class ImgAlojamientoRead(ImgAlojamientoBase):
    id_img: int


class ImgRestoBase(Schema):
    url_img: UrlImagen
    descripcion: Texto45
    id_resto: Id


class ImgRestoCreate(ImgRestoBase):
    pass


class ImgRestoUpdate(Schema):
    url_img: Optional[UrlImagen] = None
    descripcion: Optional[Texto45] = None
    id_resto: Optional[Id] = None


class ImgRestoRead(ImgRestoBase):
    id_img: int


class ImgTuristicoBase(Schema):
    url_img: UrlImagen
    descripcion: Texto45
    id_lugar_turistico: Id


class ImgTuristicoCreate(ImgTuristicoBase):
    pass


class ImgTuristicoUpdate(Schema):
    url_img: Optional[UrlImagen] = None
    descripcion: Optional[Texto45] = None
    id_lugar_turistico: Optional[Id] = None


class ImgTuristicoRead(ImgTuristicoBase):
    id_img: int


class ImgEventoBase(Schema):
    url_img: UrlImagen
    descripcion: Texto45
    id_evento: Id


class ImgEventoCreate(ImgEventoBase):
    pass


class ImgEventoUpdate(Schema):
    url_img: Optional[UrlImagen] = None
    descripcion: Optional[Texto45] = None
    id_evento: Optional[Id] = None


class ImgEventoRead(ImgEventoBase):
    id_img: int


# ---------------------------------------------------------------------------
# Clientes y sus datos de contacto
# ---------------------------------------------------------------------------
class ClienteBase(Schema):
    nombre: Texto45
    apellido: Texto45
    dni_pasaporte: Texto30
    nacionalidad: Texto60 = "Argentina"
    fecha_nacimiento: PastDate
    genero: Texto45
    activo: bool = True


class ClienteCreate(ClienteBase):
    """Registro de cliente.

    `password` llega en texto plano y se guarda sólo su hash SHA-256.
    `email` y `telefono` son opcionales para crearlos en la misma operación.
    """

    password: str = Field(
        default="123456",
        description="Texto plano; por compatibilidad, si se omite se usa '123456'.",
    )
    email: Optional[Email45] = None
    telefono: Optional[Texto45] = None


class ClienteUpdate(Schema):
    nombre: Optional[Texto45] = None
    apellido: Optional[Texto45] = None
    dni_pasaporte: Optional[Texto30] = None
    nacionalidad: Optional[Texto60] = None
    fecha_nacimiento: Optional[PastDate] = None
    genero: Optional[Texto45] = None
    activo: Optional[bool] = None
    password: Optional[str] = None
    telefonos: Optional[list[Texto45]] = None
    emails: Optional[list[Email45]] = None
    medios_pago: Optional[list[Texto45]] = None


class ClienteRead(ClienteBase):
    """Respuesta pública de cliente: nunca incluye password_hash."""

    id_cliente: int


class ClienteOut(ClienteRead):
    """Alias explícito para respuesta de cliente (garantiza que jamás se exponga password_hash)."""

    pass


ClienteResponse = ClienteOut


class ClienteResumen(Schema):
    """Autor de un comentario (sin datos sensibles)."""

    id_cliente: int
    nombre: str
    apellido: str


class TelefonoBase(Schema):
    nro_telefono: Texto45
    id_cliente: Id


class TelefonoCreate(TelefonoBase):
    pass


class TelefonoClienteCreate(Schema):
    """Para agregar teléfono desde /clientes/{id_cliente}/telefonos."""

    nro_telefono: Texto45


class TelefonoUpdate(Schema):
    nro_telefono: Optional[Texto45] = None


class TelefonoRead(TelefonoBase):
    id_telefono: int


class EmailBase(Schema):
    email: Email45
    id_cliente: Id


class EmailCreate(EmailBase):
    pass


class EmailClienteCreate(Schema):
    """Para agregar email desde /clientes/{id_cliente}/emails."""

    email: Email45


class EmailUpdate(Schema):
    email: Optional[Email45] = None


class EmailRead(Schema):
    id_email: int
    email: str
    id_cliente: int


class MedioPagoBase(Schema):
    nombre_metodo: Texto45
    id_cliente: Id


class MedioPagoCreate(MedioPagoBase):
    pass


class MedioPagoClienteCreate(Schema):
    """Para agregar medio de pago desde /clientes/{id_cliente}/medios-pago."""

    nombre_metodo: Texto45


class MedioPagoUpdate(Schema):
    nombre_metodo: Optional[Texto45] = None


class MedioPagoRead(MedioPagoBase):
    id_medio: int


class ClienteDetalle(ClienteRead):
    telefonos: list[TelefonoRead] = []
    emails: list[EmailRead] = []
    medios_pago: list[MedioPagoRead] = []


# ---------------------------------------------------------------------------
# Autenticación
# ---------------------------------------------------------------------------
class LoginRequest(Schema):
    email: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]
    password: str = Field(min_length=1, max_length=128)


class ClienteLogin(ClienteDetalle):
    """Datos del cliente autenticado (sin password_hash)."""

    email: str = Field(description="Email con el que inició sesión")


# ---------------------------------------------------------------------------
# Comentarios (estructura común + FK específica)
# ---------------------------------------------------------------------------
class _ComentarioBase(Schema):
    descripcion: Texto45
    cant_estrellas: Estrellas
    cant_likes: EnteroNoNegativo = 0
    id_cliente: Id


class ComentarioUpdate(Schema):
    descripcion: Optional[Texto45] = None
    cant_estrellas: Optional[Estrellas] = None
    cant_likes: Optional[EnteroNoNegativo] = None


class _ComentarioRead(_ComentarioBase):
    id_comentario: int
    fecha_publicacion: datetime
    cliente: Optional[ClienteResumen] = None


class ComentarioHotelCreate(_ComentarioBase):
    id_alojamiento: Id


class ComentarioHotelRead(_ComentarioRead):
    id_alojamiento: int


class ComentarioRestoCreate(_ComentarioBase):
    id_resto: Id


class ComentarioRestoRead(_ComentarioRead):
    id_resto: int


class ComentarioTuristicoCreate(_ComentarioBase):
    id_lugar_turistico: Id


class ComentarioTuristicoRead(_ComentarioRead):
    id_lugar_turistico: int


class ComentarioEventoCreate(_ComentarioBase):
    id_evento: Id


class ComentarioEventoRead(_ComentarioRead):
    id_evento: int


# ---------------------------------------------------------------------------
# Alojamientos y habitaciones
# ---------------------------------------------------------------------------
class HabitacionBase(Schema):
    nombre_habitacion: Texto45
    descripcion: Texto1000
    precio_actual: Dinero
    stock: EnteroNoNegativo
    activo: bool = True
    id_alojamiento: Id


class HabitacionCreate(HabitacionBase):
    pass


class HabitacionUpdate(Schema):
    nombre_habitacion: Optional[Texto45] = None
    descripcion: Optional[Texto1000] = None
    precio_actual: Optional[Dinero] = None
    stock: Optional[EnteroNoNegativo] = None
    activo: Optional[bool] = None
    id_alojamiento: Optional[Id] = None


class HabitacionRead(HabitacionBase):
    id_habitacion: int
    servicios: list[ServicioRead] = []


class DisponibilidadRead(Schema):
    id_habitacion: int
    fecha_inicio: date
    cantidad_dias: int
    stock: int
    unidades_libres: int
    disponible: bool


class AlojamientoBase(Schema):
    nombre_alojamiento: Texto45
    direccion: Texto255
    categoria_estrella: Texto45
    activo: bool = True
    id_tipo_alojamiento: Id
    check_in: time
    check_out: time
    horario_atencion: Texto50


class AlojamientoCreate(AlojamientoBase):
    pass


class AlojamientoUpdate(Schema):
    nombre_alojamiento: Optional[Texto45] = None
    direccion: Optional[Texto255] = None
    categoria_estrella: Optional[Texto45] = None
    activo: Optional[bool] = None
    id_tipo_alojamiento: Optional[Id] = None
    check_in: Optional[time] = None
    check_out: Optional[time] = None
    horario_atencion: Optional[Texto50] = None


class AlojamientoRead(AlojamientoBase):
    id_alojamiento: int
    rating: Optional[float] = None
    cantidad_resenas: int = 0
    precio_desde: Optional[Dinero] = None
    tipo: Optional[TipoAlojamientoRead] = None
    imagenes: list[ImgAlojamientoRead] = []


class AlojamientoDetalle(AlojamientoRead):
    servicios: list[ServicioRead] = []
    habitaciones: list[HabitacionRead] = []


# ---------------------------------------------------------------------------
# Restaurantes
# ---------------------------------------------------------------------------
class RestauranteBase(Schema):
    nombre_resto: Texto45
    direccion: Texto45
    horario_atencion: Texto50
    pagina_web: Optional[Texto255] = None
    descripcion: Texto45
    telefono: Texto45
    email: Email45


class RestauranteCreate(RestauranteBase):
    pass


class RestauranteUpdate(Schema):
    nombre_resto: Optional[Texto45] = None
    direccion: Optional[Texto45] = None
    horario_atencion: Optional[Texto50] = None
    pagina_web: Optional[Texto255] = None
    descripcion: Optional[Texto45] = None
    telefono: Optional[Texto45] = None
    email: Optional[Email45] = None


class RestauranteRead(RestauranteBase):
    id_resto: int
    email: str  # en lectura no se re-valida el formato
    rating: Optional[float] = None
    cantidad_resenas: int = 0
    imagenes: list[ImgRestoRead] = []
    tipos_comida: list[TipoComidaRead] = []
    caracteristicas: list[CaracteristicaRestoRead] = []


# ---------------------------------------------------------------------------
# Lugares turísticos, actividades y circuitos
# ---------------------------------------------------------------------------
class ActividadBase(Schema):
    nombre_actividad: Texto45
    descripcion: Texto45
    requiere_entrada: bool
    precio: Dinero
    id_lugar_turistico: Id


class ActividadCreate(ActividadBase):
    pass


class ActividadUpdate(Schema):
    nombre_actividad: Optional[Texto45] = None
    descripcion: Optional[Texto45] = None
    requiere_entrada: Optional[bool] = None
    precio: Optional[Dinero] = None
    id_lugar_turistico: Optional[Id] = None


class ActividadRead(ActividadBase):
    id_actividad: int


class LugarTuristicoBase(Schema):
    nombre_lugar: Texto45
    descripcion: Texto45
    horario: Texto45
    direccion: Texto45
    latitud: Latitud
    longitud: Longitud


class LugarTuristicoCreate(LugarTuristicoBase):
    pass


class LugarTuristicoUpdate(Schema):
    nombre_lugar: Optional[Texto45] = None
    descripcion: Optional[Texto45] = None
    horario: Optional[Texto45] = None
    direccion: Optional[Texto45] = None
    latitud: Optional[Latitud] = None
    longitud: Optional[Longitud] = None


class LugarTuristicoRead(LugarTuristicoBase):
    id_lugar_turistico: int
    rating: Optional[float] = None
    cantidad_resenas: int = 0
    imagenes: list[ImgTuristicoRead] = []


class CircuitoBase(Schema):
    nombre: Texto45
    descripcion: Texto45
    precio_base: Dinero
    hora_inicio: time
    fecha_inicio: date
    activo: bool = True


class CircuitoCreate(CircuitoBase):
    pass


class CircuitoUpdate(Schema):
    nombre: Optional[Texto45] = None
    descripcion: Optional[Texto45] = None
    precio_base: Optional[Dinero] = None
    hora_inicio: Optional[time] = None
    fecha_inicio: Optional[date] = None
    activo: Optional[bool] = None


class CircuitoRead(CircuitoBase):
    id_circuito: int


class CircuitoDetalle(CircuitoRead):
    lugares: list[LugarTuristicoRead] = []


class LugarTuristicoDetalle(LugarTuristicoRead):
    actividades: list[ActividadRead] = []
    circuitos: list[CircuitoRead] = []


# ---------------------------------------------------------------------------
# Eventos
# ---------------------------------------------------------------------------
class EventoBase(Schema):
    precio: Dinero
    nombre_evento: Texto45
    descripcion: Texto1000
    requiere_entrada: bool
    fecha_inicio: datetime
    fecha_fin: datetime
    latitud: Latitud
    longitud: Longitud
    id_localidad: Id
    id_tipo_evento: Id


class EventoCreate(EventoBase):
    @model_validator(mode="after")
    def _fechas_coherentes(self):
        if self.fecha_fin < self.fecha_inicio:
            raise ValueError("fecha_fin no puede ser anterior a fecha_inicio")
        return self


class EventoUpdate(Schema):
    precio: Optional[Dinero] = None
    nombre_evento: Optional[Texto45] = None
    descripcion: Optional[Texto1000] = None
    requiere_entrada: Optional[bool] = None
    fecha_inicio: Optional[datetime] = None
    fecha_fin: Optional[datetime] = None
    latitud: Optional[Latitud] = None
    longitud: Optional[Longitud] = None
    id_localidad: Optional[Id] = None
    id_tipo_evento: Optional[Id] = None


class EventoRead(EventoBase):
    id_evento: int
    rating: Optional[float] = None
    cantidad_resenas: int = 0
    localidad: Optional[LocalidadRead] = None
    tipo: Optional[TipoEventoRead] = None
    imagenes: list[ImgEventoRead] = []


class EventoDetalle(EventoRead):
    sponsors: list[SponsorRead] = []


# ---------------------------------------------------------------------------
# Reservas
# ---------------------------------------------------------------------------
class ReservaHabitacionIn(Schema):
    id_habitacion: Id
    fecha_inicio: date
    cantidad_dias: EnteroPositivo


class ReservaRestoIn(Schema):
    id_resto: Id
    cant_personas: EnteroPositivo
    fecha_reserva: date
    hora_reserva: time


class ReservaCircuitoIn(Schema):
    id_circuito: Id
    fecha_recorrido: date
    cant_personas: EnteroPositivo
    hora_inicio: Optional[time] = Field(
        default=None, description="Si se omite, se usa la hora de inicio del circuito."
    )


class ReservaEventoIn(Schema):
    id_evento: Id
    cant_entradas: Optional[EnteroPositivo] = None


class ReservaCreate(Schema):
    id_cliente: Id
    habitaciones: list[ReservaHabitacionIn] = []
    restaurantes: list[ReservaRestoIn] = []
    circuitos: list[ReservaCircuitoIn] = []
    eventos: list[ReservaEventoIn] = []

    @model_validator(mode="after")
    def _validar_items(self):
        grupos = {
            "habitaciones": [i.id_habitacion for i in self.habitaciones],
            "restaurantes": [i.id_resto for i in self.restaurantes],
            "circuitos": [i.id_circuito for i in self.circuitos],
            "eventos": [i.id_evento for i in self.eventos],
        }
        if not any(grupos.values()):
            raise ValueError("La reserva debe incluir al menos un ítem")
        for nombre, ids in grupos.items():
            if len(ids) != len(set(ids)):
                raise ValueError(f"Hay elementos repetidos en '{nombre}'")
        return self


class ReservaItemsIn(Schema):
    habitaciones: list[ReservaHabitacionIn] = []
    restaurantes: list[ReservaRestoIn] = []
    circuitos: list[ReservaCircuitoIn] = []
    eventos: list[ReservaEventoIn] = []

    @model_validator(mode="after")
    def _validar_items(self):
        grupos = {
            "habitaciones": [i.id_habitacion for i in self.habitaciones],
            "restaurantes": [i.id_resto for i in self.restaurantes],
            "circuitos": [i.id_circuito for i in self.circuitos],
            "eventos": [i.id_evento for i in self.eventos],
        }
        if not any(grupos.values()):
            raise ValueError("Debe incluir al menos un ítem para agregar")
        for nombre, ids in grupos.items():
            if len(ids) != len(set(ids)):
                raise ValueError(f"Hay elementos repetidos en '{nombre}'")
        return self


class AlojamientoMini(Schema):
    id_alojamiento: int
    nombre_alojamiento: str


class HabitacionResumen(Schema):
    id_habitacion: int
    nombre_habitacion: str
    alojamiento: Optional[AlojamientoMini] = None


class RestauranteResumen(Schema):
    id_resto: int
    nombre_resto: str
    direccion: str


class EventoResumen(Schema):
    id_evento: int
    nombre_evento: str
    fecha_inicio: datetime
    fecha_fin: datetime
    precio: Dinero


class ReservaHabitacionRead(Schema):
    id_habitacion: int
    fecha_inicio: date
    cantidad_dias: int
    precio_congelado: Dinero
    habitacion: Optional[HabitacionResumen] = None

    @computed_field
    @property
    def fecha_fin(self) -> date:
        return self.fecha_inicio + timedelta(days=self.cantidad_dias)

    @computed_field
    @property
    def subtotal(self) -> float:
        return float(self.precio_congelado * self.cantidad_dias)


class ReservaRestoRead(Schema):
    id_resto: int
    cant_personas: int
    fecha_reserva: date
    hora_reserva: time
    restaurante: Optional[RestauranteResumen] = None


class ReservaCircuitoRead(Schema):
    id_circuito: int
    hora_inicio: time
    fecha_recorrido: date
    cant_personas: int
    circuito: Optional[CircuitoRead] = None


class ReservaEventoRead(Schema):
    id_evento: int
    cant_entradas: Optional[int] = None
    evento: Optional[EventoResumen] = None


class ReservaRead(Schema):
    id_reserva: int
    id_cliente: int
    cancelado: bool
    habitaciones: list[ReservaHabitacionRead] = []
    restaurantes: list[ReservaRestoRead] = []
    circuitos: list[ReservaCircuitoRead] = []
    eventos: list[ReservaEventoRead] = []


# ---------------------------------------------------------------------------
# Consultas SQL nativas (/consultas)
# ---------------------------------------------------------------------------
class ConsultaAgendaEventoRead(Schema):
    nombre_evento: str
    nombre_localidad: str
    tipo_evento: str
    fecha_inicio: datetime
    precio: float


class ConsultaRestauranteComentadoRead(Schema):
    nombre_resto: str
    cantidad_comentarios: int
    promedio_estrellas: float


class ConsultaEventoPatrocinadoresRead(Schema):
    nombre_evento: str
    fecha_inicio: datetime
    cantidad_patrocinadores: int


class ConsultaCircuitoLugarRead(Schema):
    nombre_circuito: str
    nombre_lugar: str
    direccion: str
    horario: str


class ConsultaImporteReservaHabitacionRead(Schema):
    id_reserva: int
    nombre: str
    apellido: str
    nombre_habitacion: str
    fecha_inicio: date
    cantidad_noches: int
    precio_congelado: float
    importe: float
