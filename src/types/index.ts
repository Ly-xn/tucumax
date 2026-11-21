// Tipos exactos mapeados del backend TucuMax (schemas.py)

export interface TipoAlojamientoRead {
  id_tipo_alojamiento: number;
  nombre_tipo: string;
}

export interface ServicioRead {
  id_servicio: number;
  nombre_servicio: string;
}

export interface ImgAlojamientoRead {
  id_img: number;
  url_img: string;
  descripcion: string;
  tipo_img: string;
  id_alojamiento: number;
}

export interface HabitacionRead {
  id_habitacion: number;
  nombre_habitacion: string;
  descripcion: string;
  precio_actual: number;
  stock: number;
  activo: boolean;
  id_alojamiento: number;
  servicios: ServicioRead[];
}

export interface AlojamientoRead {
  id_alojamiento: number;
  nombre_alojamiento: string;
  direccion: string;
  categoria_estrella: string;
  activo: boolean;
  id_tipo_alojamiento: number;
  check_in: string;
  check_out: string;
  horario_atencion: string;
  rating: number | null;
  cantidad_resenas: number;
  precio_desde: number | null;
  tipo?: TipoAlojamientoRead;
  imagenes: ImgAlojamientoRead[];
}

export interface AlojamientoDetalle extends AlojamientoRead {
  servicios: ServicioRead[];
  habitaciones: HabitacionRead[];
}

export interface DisponibilidadRead {
  id_habitacion: number;
  fecha_inicio: string;
  cantidad_dias: number;
  stock: number;
  unidades_libres: number;
  disponible: boolean;
}

export interface TipoEventoRead {
  id_tipo_evento: number;
  nombre_tipo: string;
}

export interface LocalidadRead {
  id_localidad: number;
  nombre_localidad: string;
  descripcion: string;
}

export interface SponsorRead {
  id_sponsor: number;
  nombre_sponsor: string;
}

export interface ImgEventoRead {
  id_img: number;
  url_img: string;
  descripcion: string;
  id_evento: number;
}

export interface EventoRead {
  id_evento: number;
  precio: number;
  nombre_evento: string;
  descripcion: string;
  requiere_entrada: boolean;
  fecha_inicio: string;
  fecha_fin: string;
  latitud: number;
  longitud: number;
  id_localidad: number;
  id_tipo_evento: number;
  rating: number | null;
  cantidad_resenas: number;
  localidad?: LocalidadRead;
  tipo?: TipoEventoRead;
  imagenes: ImgEventoRead[];
}

export interface EventoDetalle extends EventoRead {
  sponsors: SponsorRead[];
}

// ---------------------------------------------------------------------------
// Restaurantes
// ---------------------------------------------------------------------------
export interface TipoComidaRead {
  id_tipo_comida: number;
  nombre: string;
}

export interface CaracteristicaRestoRead {
  id_caract: number;
  nombre_caract: string;
  rango_precio: string;
}

export interface ImgRestoRead {
  id_img: number;
  url_img: string;
  descripcion: string;
  id_resto: number;
}

export interface RestauranteRead {
  id_resto: number;
  nombre_resto: string;
  direccion: string;
  horario_atencion: string;
  pagina_web: string | null;
  descripcion: string;
  telefono: string;
  email: string;
  rating: number | null;
  cantidad_resenas: number;
  imagenes: ImgRestoRead[];
  tipos_comida: TipoComidaRead[];
  caracteristicas: CaracteristicaRestoRead[];
}

// ---------------------------------------------------------------------------
// Lugares Turísticos & Actividades
// ---------------------------------------------------------------------------
export interface ImgTuristicoRead {
  id_img: number;
  url_img: string;
  descripcion: string;
  id_lugar_turistico: number;
}

export interface ActividadRead {
  id_actividad: number;
  nombre_actividad: string;
  descripcion: string;
  requiere_entrada: boolean;
  precio: number;
  id_lugar_turistico: number;
}

export interface LugarTuristicoRead {
  id_lugar_turistico: number;
  nombre_lugar: string;
  descripcion: string;
  horario: string;
  direccion: string;
  latitud: number;
  longitud: number;
  rating: number | null;
  cantidad_resenas: number;
  imagenes: ImgTuristicoRead[];
}

export interface LugarTuristicoDetalle extends LugarTuristicoRead {
  actividades: ActividadRead[];
  circuitos: CircuitoRead[];
}

// ---------------------------------------------------------------------------
// Circuitos
// ---------------------------------------------------------------------------
export interface CircuitoRead {
  id_circuito: number;
  nombre: string;
  descripcion: string;
  precio_base: number;
  hora_inicio: string;
  fecha_inicio: string;
  activo: boolean;
}

export interface CircuitoDetalle extends CircuitoRead {
  lugares: LugarTuristicoRead[];
}

// ---------------------------------------------------------------------------
// Comentarios / Reseñas
// ---------------------------------------------------------------------------
export interface ClienteResumen {
  id_cliente: number;
  nombre: string;
  apellido: string;
}

export interface ComentarioRead {
  id_comentario: number;
  descripcion: string;
  cant_estrellas: number;
  cant_likes: number;
  id_cliente: number;
  fecha_publicacion: string;
  cliente: ClienteResumen | null;
  id_alojamiento?: number;
  id_resto?: number;
  id_lugar_turistico?: number;
  id_evento?: number;
}

export interface ComentarioCreatePayload {
  descripcion: string;
  cant_estrellas: number;
  id_cliente: number;
  id_alojamiento?: number;
  id_resto?: number;
  id_lugar_turistico?: number;
  id_evento?: number;
}

// ---------------------------------------------------------------------------
// Clientes & Contacto
// ---------------------------------------------------------------------------
export interface ClienteBase {
  nombre: string;
  apellido: string;
  dni_pasaporte: string;
  nacionalidad?: string;
  fecha_nacimiento: string;
  genero: string;
  activo?: boolean;
}

export interface ClienteRead extends ClienteBase {
  id_cliente: number;
  activo: boolean;
}

export interface TelefonoRead {
  id_telefono: number;
  nro_telefono: string;
  id_cliente: number;
}

export interface EmailRead {
  id_email: number;
  email: string;
  id_cliente: number;
}

export interface MedioPagoRead {
  id_medio: number;
  nombre_metodo: string;
  id_cliente: number;
}

export interface ClienteDetalle extends ClienteRead {
  telefonos: TelefonoRead[];
  emails: EmailRead[];
  medios_pago: MedioPagoRead[];
}

export interface ClienteCreate {
  nombre: string;
  apellido: string;
  dni_pasaporte: string;
  nacionalidad?: string;
  fecha_nacimiento: string;
  genero: string;
  password: string;
  email?: string;
  telefono?: string;
  activo?: boolean;
}

export interface ClienteUpdate {
  nombre?: string;
  apellido?: string;
  dni_pasaporte?: string;
  nacionalidad?: string;
  fecha_nacimiento?: string;
  genero?: string;
  activo?: boolean;
  password?: string;
  telefonos?: string[];
  emails?: string[];
  medios_pago?: string[];
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ClienteLogin extends ClienteDetalle {
  email: string;
}

export interface TelefonoCreate {
  nro_telefono: string;
  id_cliente: number;
}

export interface EmailCreate {
  email: string;
  id_cliente: number;
}

export interface MedioPagoCreate {
  nombre_metodo: string;
  id_cliente: number;
}

// ---------------------------------------------------------------------------
// Reservas
// ---------------------------------------------------------------------------
export interface ReservaHabitacionIn {
  id_habitacion: number;
  fecha_inicio: string;
  cantidad_dias: number;
}

export interface ReservaRestoIn {
  id_resto: number;
  cant_personas: number;
  fecha_reserva: string;
  hora_reserva: string;
}

export interface ReservaCircuitoIn {
  id_circuito: number;
  fecha_recorrido: string;
  cant_personas: number;
  hora_inicio?: string;
}

export interface ReservaEventoIn {
  id_evento: number;
  cant_entradas?: number;
}

export interface ReservaCreate {
  id_cliente: number;
  habitaciones?: ReservaHabitacionIn[];
  restaurantes?: ReservaRestoIn[];
  circuitos?: ReservaCircuitoIn[];
  eventos?: ReservaEventoIn[];
}

export interface AlojamientoMini {
  id_alojamiento: number;
  nombre_alojamiento: string;
}

export interface HabitacionResumen {
  id_habitacion: number;
  nombre_habitacion: string;
  alojamiento?: AlojamientoMini;
}

export interface RestauranteResumen {
  id_resto: number;
  nombre_resto: string;
  direccion: string;
}

export interface EventoResumen {
  id_evento: number;
  nombre_evento: string;
  fecha_inicio: string;
  fecha_fin: string;
  precio: number;
}

export interface ReservaHabitacionRead {
  id_habitacion: number;
  fecha_inicio: string;
  cantidad_dias: number;
  precio_congelado: number;
  habitacion?: HabitacionResumen;
  fecha_fin: string;
  subtotal: number;
}

export interface ReservaRestoRead {
  id_resto: number;
  cant_personas: number;
  fecha_reserva: string;
  hora_reserva: string;
  restaurante?: RestauranteResumen;
}

export interface ReservaCircuitoRead {
  id_circuito: number;
  hora_inicio: string;
  fecha_recorrido: string;
  cant_personas: number;
  circuito?: CircuitoRead;
}

export interface ReservaEventoRead {
  id_evento: number;
  cant_entradas?: number;
  evento?: EventoResumen;
}

export interface ReservaRead {
  id_reserva: number;
  id_cliente: number;
  cancelado: boolean;
  habitaciones: ReservaHabitacionRead[];
  restaurantes: ReservaRestoRead[];
  circuitos: ReservaCircuitoRead[];
  eventos: ReservaEventoRead[];
}

// ---------------------------------------------------------------------------
// Consultas SQL nativas (Panel de Consultas)
// ---------------------------------------------------------------------------
export interface ConsultaAgendaEventoRead {
  nombre_evento: string;
  nombre_localidad: string;
  tipo_evento: string;
  fecha_inicio: string;
  precio: number;
}

export interface ConsultaRestauranteComentadoRead {
  nombre_resto: string;
  cantidad_comentarios: number;
  promedio_estrellas: number;
}

export interface ConsultaEventoPatrocinadoresRead {
  nombre_evento: string;
  fecha_inicio: string;
  cantidad_patrocinadores: number;
}

export interface ConsultaCircuitoLugarRead {
  nombre_circuito: string;
  nombre_lugar: string;
  direccion: string;
  horario: string;
}

export interface ConsultaImporteReservaHabitacionRead {
  id_reserva: number;
  nombre: string;
  apellido: string;
  nombre_habitacion: string;
  fecha_inicio: string;
  cantidad_noches: number;
  precio_congelado: number;
  importe: number;
}
