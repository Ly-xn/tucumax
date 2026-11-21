import {
  AlojamientoRead,
  AlojamientoDetalle,
  DisponibilidadRead,
  EventoRead,
  EventoDetalle,
  TipoAlojamientoRead,
  TipoEventoRead,
  LocalidadRead,
  ServicioRead,
  ClienteRead,
  ClienteDetalle,
  ClienteCreate,
  ClienteUpdate,
  TelefonoCreate,
  TelefonoRead,
  EmailCreate,
  EmailRead,
  MedioPagoCreate,
  MedioPagoRead,
  ReservaCreate,
  ReservaRead,
  RestauranteRead,
  TipoComidaRead,
  CaracteristicaRestoRead,
  LugarTuristicoRead,
  LugarTuristicoDetalle,
  CircuitoRead,
  CircuitoDetalle,
  ComentarioRead,
  ComentarioCreatePayload,
  LoginRequest,
  ClienteLogin,
  ConsultaAgendaEventoRead,
  ConsultaRestauranteComentadoRead,
  ConsultaEventoPatrocinadoresRead,
  ConsultaCircuitoLugarRead,
  ConsultaImporteReservaHabitacionRead,
} from '../types';

const RAW_API_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://127.0.0.1:8001';

export const API_BASE_URL = RAW_API_URL.trim().replace(/\/+$/, '');

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  try {
    const response = await fetch(url, { ...options, headers });
    if (!response.ok) {
      let errorMsg = `Error ${response.status}: ${response.statusText}`;
      try {
        const errorData = await response.json();
        if (errorData.detail) {
          if (typeof errorData.detail === 'string') {
            errorMsg = errorData.detail;
          } else if (Array.isArray(errorData.detail)) {
            errorMsg = errorData.detail.map((e: any) => e.msg || e.detail).join(', ');
          }
        }
      } catch {
        // Fallback to HTTP statusText
      }
      const customErr: any = new Error(errorMsg);
      customErr.status = response.status;
      throw customErr;
    }

    if (response.status === 204) {
      return {} as T;
    }

    return await response.json();
  } catch (err: any) {
    if (err.name === 'TypeError' && err.message.includes('fetch')) {
      throw new Error(`No se pudo conectar con el servidor en ${API_BASE_URL}. Asegurate de que el backend esté corriendo.`);
    }
    throw err;
  }
}

// ---------------------------------------------------------------------------
// Alojamientos & Habitaciones
// ---------------------------------------------------------------------------
export async function getAlojamientos(params: {
  q?: string;
  id_tipo_alojamiento?: number;
  id_servicio?: number;
  skip?: number;
  limit?: number;
} = {}): Promise<AlojamientoRead[]> {
  const query = new URLSearchParams();
  if (params.q) query.append('q', params.q);
  if (params.id_tipo_alojamiento) query.append('id_tipo_alojamiento', params.id_tipo_alojamiento.toString());
  if (params.id_servicio) query.append('id_servicio', params.id_servicio.toString());
  if (params.skip) query.append('skip', params.skip.toString());
  if (params.limit) query.append('limit', params.limit.toString());

  const qs = query.toString();
  return request<AlojamientoRead[]>(`/alojamientos${qs ? `?${qs}` : ''}`);
}

export async function getAlojamiento(id: number): Promise<AlojamientoDetalle> {
  return request<AlojamientoDetalle>(`/alojamientos/${id}`);
}

export async function checkDisponibilidad(
  idHabitacion: number,
  fechaInicio: string,
  cantidadDias: number
): Promise<DisponibilidadRead> {
  return request<DisponibilidadRead>(
    `/habitaciones/${idHabitacion}/disponibilidad?fecha_inicio=${fechaInicio}&cantidad_dias=${cantidadDias}`
  );
}

// ---------------------------------------------------------------------------
// Eventos
// ---------------------------------------------------------------------------
export async function getEventos(params: {
  q?: string;
  id_localidad?: number;
  id_tipo_evento?: number;
  desde?: string;
  hasta?: string;
  skip?: number;
  limit?: number;
} = {}): Promise<EventoRead[]> {
  const query = new URLSearchParams();
  if (params.q) query.append('q', params.q);
  if (params.id_localidad) query.append('id_localidad', params.id_localidad.toString());
  if (params.id_tipo_evento) query.append('id_tipo_evento', params.id_tipo_evento.toString());
  if (params.desde) query.append('desde', params.desde);
  if (params.hasta) query.append('hasta', params.hasta);
  if (params.skip) query.append('skip', params.skip.toString());
  if (params.limit) query.append('limit', params.limit.toString());

  const qs = query.toString();
  return request<EventoRead[]>(`/eventos${qs ? `?${qs}` : ''}`);
}

export async function getEvento(id: number): Promise<EventoDetalle> {
  return request<EventoDetalle>(`/eventos/${id}`);
}

// ---------------------------------------------------------------------------
// Restaurantes
// ---------------------------------------------------------------------------
export async function getRestaurantes(params: {
  q?: string;
  id_tipo_comida?: number;
  id_caract?: number;
  skip?: number;
  limit?: number;
} = {}): Promise<RestauranteRead[]> {
  const query = new URLSearchParams();
  if (params.q) query.append('q', params.q);
  if (params.id_tipo_comida) query.append('id_tipo_comida', params.id_tipo_comida.toString());
  if (params.id_caract) query.append('id_caract', params.id_caract.toString());
  if (params.skip) query.append('skip', params.skip.toString());
  if (params.limit) query.append('limit', params.limit.toString());

  const qs = query.toString();
  return request<RestauranteRead[]>(`/restaurantes${qs ? `?${qs}` : ''}`);
}

export async function getRestaurante(id: number): Promise<RestauranteRead> {
  return request<RestauranteRead>(`/restaurantes/${id}`);
}

// ---------------------------------------------------------------------------
// Lugares Turísticos
// ---------------------------------------------------------------------------
export async function getLugaresTuristicos(params: {
  q?: string;
  skip?: number;
  limit?: number;
} = {}): Promise<LugarTuristicoRead[]> {
  const query = new URLSearchParams();
  if (params.q) query.append('q', params.q);
  if (params.skip) query.append('skip', params.skip.toString());
  if (params.limit) query.append('limit', params.limit.toString());

  const qs = query.toString();
  return request<LugarTuristicoRead[]>(`/lugares-turisticos${qs ? `?${qs}` : ''}`);
}

export async function getLugarTuristico(id: number): Promise<LugarTuristicoDetalle> {
  return request<LugarTuristicoDetalle>(`/lugares-turisticos/${id}`);
}

// ---------------------------------------------------------------------------
// Circuitos
// ---------------------------------------------------------------------------
export async function getCircuitos(params: {
  q?: string;
  skip?: number;
  limit?: number;
} = {}): Promise<CircuitoRead[]> {
  const query = new URLSearchParams();
  if (params.q) query.append('q', params.q);
  if (params.skip) query.append('skip', params.skip.toString());
  if (params.limit) query.append('limit', params.limit.toString());

  const qs = query.toString();
  return request<CircuitoRead[]>(`/circuitos${qs ? `?${qs}` : ''}`);
}

export async function getCircuito(id: number): Promise<CircuitoDetalle> {
  return request<CircuitoDetalle>(`/circuitos/${id}`);
}

// ---------------------------------------------------------------------------
// Catálogos
// ---------------------------------------------------------------------------
export async function getTiposAlojamiento(): Promise<TipoAlojamientoRead[]> {
  return request<TipoAlojamientoRead[]>('/tipos-alojamiento');
}

export async function getTiposEvento(): Promise<TipoEventoRead[]> {
  return request<TipoEventoRead[]>('/tipos-evento');
}

export async function getLocalidades(): Promise<LocalidadRead[]> {
  return request<LocalidadRead[]>('/localidades');
}

export async function getServicios(): Promise<ServicioRead[]> {
  return request<ServicioRead[]>('/servicios');
}

export async function getTiposComida(): Promise<TipoComidaRead[]> {
  return request<TipoComidaRead[]>('/tipos-comida');
}

export async function getCaracteristicasResto(): Promise<CaracteristicaRestoRead[]> {
  return request<CaracteristicaRestoRead[]>('/caracteristicas-resto');
}

// ---------------------------------------------------------------------------
// Reseñas & Comentarios
// ---------------------------------------------------------------------------
export async function getComentarios(
  type: 'alojamiento' | 'evento' | 'restaurante' | 'lugar',
  id: number
): Promise<ComentarioRead[]> {
  const pathMap = {
    alojamiento: `/alojamientos/${id}/comentarios`,
    evento: `/eventos/${id}/comentarios`,
    restaurante: `/restaurantes/${id}/comentarios`,
    lugar: `/lugares-turisticos/${id}/comentarios`,
  };
  return request<ComentarioRead[]>(pathMap[type]);
}

export async function createComentario(
  type: 'alojamiento' | 'evento' | 'restaurante' | 'lugar',
  payload: ComentarioCreatePayload
): Promise<ComentarioRead> {
  const pathMap = {
    alojamiento: '/comentarios-alojamiento',
    evento: '/comentarios-evento',
    restaurante: '/comentarios-restaurante',
    lugar: '/comentarios-lugar',
  };
  return request<ComentarioRead>(pathMap[type], {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function likeComentario(
  type: 'alojamiento' | 'evento' | 'restaurante' | 'lugar',
  idComentario: number
): Promise<ComentarioRead> {
  const pathMap = {
    alojamiento: `/comentarios-alojamiento/${idComentario}/like`,
    evento: `/comentarios-evento/${idComentario}/like`,
    restaurante: `/comentarios-restaurante/${idComentario}/like`,
    lugar: `/comentarios-lugar/${idComentario}/like`,
  };
  return request<ComentarioRead>(pathMap[type], {
    method: 'POST',
  });
}

export async function unlikeComentario(
  type: 'alojamiento' | 'evento' | 'restaurante' | 'lugar',
  idComentario: number
): Promise<ComentarioRead> {
  const pathMap = {
    alojamiento: `/comentarios-alojamiento/${idComentario}/like`,
    evento: `/comentarios-evento/${idComentario}/like`,
    restaurante: `/comentarios-restaurante/${idComentario}/like`,
    lugar: `/comentarios-lugar/${idComentario}/like`,
  };
  return request<ComentarioRead>(pathMap[type], {
    method: 'DELETE',
  });
}

// ---------------------------------------------------------------------------
// Autenticación & Clientes
// ---------------------------------------------------------------------------
export async function login(payload: LoginRequest): Promise<ClienteLogin> {
  return request<ClienteLogin>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getClientes(q?: string): Promise<ClienteRead[]> {
  const qs = q ? `?q=${encodeURIComponent(q)}` : '';
  return request<ClienteRead[]>(`/clientes${qs}`);
}

export async function getEmails(): Promise<EmailRead[]> {
  return request<EmailRead[]>('/emails');
}

export async function getCliente(id: number): Promise<ClienteDetalle> {
  return request<ClienteDetalle>(`/clientes/${id}`);
}

export async function createCliente(data: ClienteCreate): Promise<ClienteRead> {
  return request<ClienteRead>('/clientes', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateCliente(id: number, data: ClienteUpdate): Promise<ClienteDetalle> {
  return request<ClienteDetalle>(`/clientes/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function addClienteTelefono(data: TelefonoCreate): Promise<TelefonoRead> {
  return request<TelefonoRead>('/telefonos', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function deleteClienteTelefono(idCliente: number, idTelefono: number): Promise<void> {
  return request<void>(`/clientes/${idCliente}/telefonos/${idTelefono}`, {
    method: 'DELETE',
  });
}

export async function addClienteEmail(data: EmailCreate): Promise<EmailRead> {
  return request<EmailRead>('/emails', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function deleteClienteEmail(idCliente: number, idEmail: number): Promise<void> {
  return request<void>(`/clientes/${idCliente}/emails/${idEmail}`, {
    method: 'DELETE',
  });
}

export async function addClienteMedioPago(data: MedioPagoCreate): Promise<MedioPagoRead> {
  return request<MedioPagoRead>('/medios-pago', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function deleteClienteMedioPago(idCliente: number, idMedio: number): Promise<void> {
  return request<void>(`/clientes/${idCliente}/medios-pago/${idMedio}`, {
    method: 'DELETE',
  });
}

// ---------------------------------------------------------------------------
// Reservas
// ---------------------------------------------------------------------------
export async function getReservasCliente(
  clienteId: number,
  incluirCanceladas: boolean = true
): Promise<ReservaRead[]> {
  return request<ReservaRead[]>(
    `/clientes/${clienteId}/reservas?incluir_canceladas=${incluirCanceladas}`
  );
}

export async function createReserva(payload: ReservaCreate): Promise<ReservaRead> {
  return request<ReservaRead>('/reservas', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function addItemToReserva(
  idReserva: number,
  payload: Omit<ReservaCreate, 'id_cliente'>
): Promise<ReservaRead> {
  return request<ReservaRead>(`/reservas/${idReserva}/items`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function cancelarReserva(idReserva: number): Promise<ReservaRead> {
  return request<ReservaRead>(`/reservas/${idReserva}/cancelar`, {
    method: 'PATCH',
  });
}

// ---------------------------------------------------------------------------
// Consultas SQL nativas (Panel de Consultas)
// ---------------------------------------------------------------------------
export async function getConsultaAgendaEventos(params: {
  localidad: string;
  fecha_desde: string;
  fecha_hasta: string;
}): Promise<ConsultaAgendaEventoRead[]> {
  const query = new URLSearchParams({
    localidad: params.localidad,
    fecha_desde: params.fecha_desde,
    fecha_hasta: params.fecha_hasta,
  });
  return request<ConsultaAgendaEventoRead[]>(`/consultas/agenda-eventos?${query.toString()}`);
}

export async function getConsultaRestaurantesComentados(): Promise<
  ConsultaRestauranteComentadoRead[]
> {
  return request<ConsultaRestauranteComentadoRead[]>('/consultas/restaurantes-comentados');
}

export async function getConsultaEventosPatrocinadores(params: {
  mes: number;
  anio?: number;
}): Promise<ConsultaEventoPatrocinadoresRead[]> {
  const query = new URLSearchParams({ mes: params.mes.toString() });
  if (params.anio !== undefined) {
    query.append('anio', params.anio.toString());
  }
  return request<ConsultaEventoPatrocinadoresRead[]>(
    `/consultas/eventos-patrocinadores?${query.toString()}`
  );
}

export async function getConsultaCircuitoLugares(
  idCircuito: number
): Promise<ConsultaCircuitoLugarRead[]> {
  return request<ConsultaCircuitoLugarRead[]>(`/consultas/circuito-lugares/${idCircuito}`);
}

export async function getConsultaImporteReservasHabitacion(params: {
  mes: number;
  anio?: number;
}): Promise<ConsultaImporteReservaHabitacionRead[]> {
  const query = new URLSearchParams({ mes: params.mes.toString() });
  if (params.anio !== undefined) {
    query.append('anio', params.anio.toString());
  }
  return request<ConsultaImporteReservaHabitacionRead[]>(
    `/consultas/importe-reservas-habitacion?${query.toString()}`
  );
}
