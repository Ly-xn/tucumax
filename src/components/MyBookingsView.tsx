import React, { useState, useEffect } from 'react';
import {
  CalendarCheck,
  Calendar,
  Bed,
  Sparkles,
  UtensilsCrossed,
  Route,
  CheckCircle2,
  XCircle,
  ArrowRight,
  User,
  Trash2,
  RefreshCw,
  Clock,
  Users,
  MapPin,
} from 'lucide-react';
import { ReservaRead } from '../types';
import { useClient } from '../context/ClientContext';
import * as api from '../services/api';

interface MyBookingsViewProps {
  onExploreCatalog: () => void;
}

export const MyBookingsView: React.FC<MyBookingsViewProps> = ({ onExploreCatalog }) => {
  const { currentClient, openAuthModal, showToast } = useClient();

  const [reservas, setReservas] = useState<ReservaRead[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'activas' | 'canceladas' | 'todas'>('activas');
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const fetchReservas = async () => {
    if (!currentClient) {
      setReservas([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const data = await api.getReservasCliente(currentClient.id_cliente, true);
      setReservas(data);
    } catch (err: any) {
      console.error('Error fetching reservations:', err);
      showToast('No se pudieron cargar tus reservas', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReservas();
  }, [currentClient?.id_cliente]);

  const getReservaHeaderInfo = (reserva: ReservaRead, index: number) => {
    const parts: string[] = [];
    let itemCount = 0;
    if (reserva.habitaciones && reserva.habitaciones.length > 0) {
      parts.push(`${reserva.habitaciones.length} ${reserva.habitaciones.length === 1 ? 'Alojamiento' : 'Alojamientos'}`);
      itemCount += reserva.habitaciones.length;
    }
    if (reserva.restaurantes && reserva.restaurantes.length > 0) {
      parts.push(`${reserva.restaurantes.length} ${reserva.restaurantes.length === 1 ? 'Mesa Restó' : 'Mesas Restó'}`);
      itemCount += reserva.restaurantes.length;
    }
    if (reserva.eventos && reserva.eventos.length > 0) {
      parts.push(`${reserva.eventos.length} ${reserva.eventos.length === 1 ? 'Evento' : 'Eventos'}`);
      itemCount += reserva.eventos.length;
    }
    if (reserva.circuitos && reserva.circuitos.length > 0) {
      parts.push(`${reserva.circuitos.length} ${reserva.circuitos.length === 1 ? 'Excursión' : 'Excursiones'}`);
      itemCount += reserva.circuitos.length;
    }

    const isComposite = parts.length > 1 || itemCount > 1;
    const title = isComposite
      ? `Viaje / Reserva #${index + 1}`
      : `Reserva #${index + 1}: ${parts[0] || 'Servicio Turístico'}`;

    const summary = parts.join(' • ');

    return { title, summary, isComposite, itemCount };
  };

  const calculateReservaTotal = (reserva: ReservaRead): number => {
    let total = 0;
    if (reserva.habitaciones) {
      for (const h of reserva.habitaciones) {
        total += h.subtotal ?? (h.precio_congelado * h.cantidad_dias);
      }
    }
    if (reserva.eventos) {
      for (const e of reserva.eventos) {
        const p = e.evento?.precio ?? 0;
        total += p * (e.cant_entradas ?? 1);
      }
    }
    if (reserva.circuitos) {
      for (const c of reserva.circuitos) {
        const p = c.circuito?.precio_base ?? 0;
        total += p * c.cant_personas;
      }
    }
    return total;
  };

  const handleCancelBooking = async (idReserva: number) => {
    if (!window.confirm('¿Estás seguro de que deseás cancelar esta reserva?')) {
      return;
    }

    setCancellingId(idReserva);
    try {
      await api.cancelarReserva(idReserva);
      showToast('Reserva cancelada exitosamente.', 'info');
      await fetchReservas();
    } catch (err: any) {
      console.error('Error cancelling reservation:', err);
      showToast(err.message || 'Error al cancelar la reserva.', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  if (!currentClient) {
    return (
      <div className="max-w-2xl mx-auto py-16 px-6 text-center animate-fade-in">
        <div className="w-16 h-16 rounded-full bg-[#ebebeb] flex items-center justify-center mx-auto mb-4 text-[#222222]">
          <User className="w-8 h-8" />
        </div>
        <h2 className="text-[22px] font-bold text-[#222222] mb-2">
          Iniciá sesión para ver tus reservas
        </h2>
        <p className="text-[14px] text-[#6a6a6a] mb-6">
          Ingresá con tu cuenta para consultar el itinerario de tus alojamientos, mesas y excursiones en Tucumán.
        </p>
        <button
          onClick={() => openAuthModal('login')}
          className="w-full sm:w-auto min-h-[46px] px-6 py-3 bg-[#ff385c] hover:bg-[#e00b41] text-white font-semibold text-sm rounded-full transition-all cursor-pointer inline-flex items-center justify-center gap-2 shadow-sm"
        >
          <User className="w-[16px] h-[16px]" /> Ingresar o registrarme
        </button>
      </div>
    );
  }

  const filteredReservas = reservas.filter((r) => {
    if (filter === 'activas') return !r.cancelado;
    if (filter === 'canceladas') return r.cancelado;
    return true;
  });

  return (
    <div className="max-w-5xl mx-auto py-8 sm:py-10 px-[16px] sm:px-[32px] lg:px-[48px] animate-fade-in">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-[16px] pb-6 border-b border-[#ebebeb]">
        <div>
          <h1 className="text-[26px] sm:text-[28px] font-bold text-[#222222] tracking-tight">Mis Reservas</h1>
          <p className="text-sm text-[#6a6a6a] mt-0.5 break-words">
            Cuenta de:{' '}
            <strong className="text-[#222222]">
              {currentClient.nombre} {currentClient.apellido}
            </strong>{' '}
            ({currentClient.emails?.[0]?.email || 'Cliente verificado'})
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            onClick={fetchReservas}
            title="Actualizar reservas"
            aria-label="Actualizar reservas"
            className="w-[44px] h-[44px] sm:w-[38px] sm:h-[38px] rounded-full border border-[#ebebeb] bg-white hover:bg-[#f7f7f7] text-[#6a6a6a] transition-colors cursor-pointer flex items-center justify-center shrink-0"
          >
            <RefreshCw className={`w-[16px] h-[16px] ${loading ? 'animate-spin' : ''}`} />
          </button>

          {/* Filter Pills */}
          <div className="flex p-1 bg-white border border-[#ebebeb] rounded-full shadow-xs overflow-x-auto no-scrollbar max-w-full">
            <button
              onClick={() => setFilter('activas')}
              className={`px-3.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded-full transition-all cursor-pointer whitespace-nowrap ${
                filter === 'activas'
                  ? 'bg-[#222222] text-white'
                  : 'text-[#6a6a6a] hover:text-[#222222]'
              }`}
            >
              Activas ({reservas.filter((r) => !r.cancelado).length})
            </button>
            <button
              onClick={() => setFilter('canceladas')}
              className={`px-3.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded-full transition-all cursor-pointer whitespace-nowrap ${
                filter === 'canceladas'
                  ? 'bg-[#222222] text-white'
                  : 'text-[#6a6a6a] hover:text-[#222222]'
              }`}
            >
              Canceladas ({reservas.filter((r) => r.cancelado).length})
            </button>
            <button
              onClick={() => setFilter('todas')}
              className={`px-3.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-semibold rounded-full transition-all cursor-pointer whitespace-nowrap ${
                filter === 'todas'
                  ? 'bg-[#222222] text-white'
                  : 'text-[#6a6a6a] hover:text-[#222222]'
              }`}
            >
              Todas ({reservas.length})
            </button>
          </div>
        </div>
      </div>

      {/* Bookings List */}
      <div className="mt-8 space-y-6">
        {loading ? (
          <div className="py-16 text-center">
            <div className="w-8 h-8 border-3 border-[#ff385c] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm font-medium text-[#6a6a6a]">Cargando tus reservas...</p>
          </div>
        ) : filteredReservas.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#ebebeb] p-12 text-center max-w-lg mx-auto">
            <CalendarCheck className="w-12 h-12 text-[#c1c1c1] mx-auto mb-3" />
            <h3 className="text-lg font-bold text-[#222222] mb-1">
              {filter === 'activas'
                ? 'No tenés reservas activas en este momento'
                : 'No se encontraron reservas'}
            </h3>
            <p className="text-xs text-[#6a6a6a] mb-6">
              Descubrí los mejores hoteles, restaurantes, lugares y circuitos de Tucumán.
            </p>
            <button
              onClick={onExploreCatalog}
              className="px-6 py-3 bg-[#ff385c] hover:bg-[#e00b41] text-white font-semibold text-sm rounded-full transition-all shadow-sm cursor-pointer inline-flex items-center gap-2"
            >
              Explorar el catálogo de Tucumax <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          filteredReservas.map((reserva, idx) => {
            const isCancelled = reserva.cancelado;
            const headerInfo = getReservaHeaderInfo(reserva, idx);
            const totalGeneral = calculateReservaTotal(reserva);

            return (
              <div
                key={reserva.id_reserva}
                className={`bg-white rounded-2xl border transition-all overflow-hidden ${
                  isCancelled
                    ? 'border-[#ebebeb] opacity-75'
                    : 'border-[#ebebeb] hover:border-[#c1c1c1] shadow-xs'
                }`}
              >
                {/* Header with semantic title (correlative user numbering and composite tag) */}
                <div className="px-6 py-4 bg-[#f7f7f7] border-b border-[#ebebeb] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-[15px] font-bold text-[#222222]">
                      {headerInfo.title}
                    </span>

                    {headerInfo.isComposite && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                        Reserva Compuesta ({headerInfo.itemCount} servicios)
                      </span>
                    )}

                    {isCancelled ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-zinc-200 text-zinc-700">
                        <XCircle className="w-3 h-3 text-zinc-500" /> Cancelada
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Confirmada y Activa
                      </span>
                    )}
                  </div>

                  {!isCancelled && (
                    <button
                      onClick={() => handleCancelBooking(reserva.id_reserva)}
                      disabled={cancellingId === reserva.id_reserva}
                      className="w-full sm:w-auto min-h-[44px] sm:min-h-[36px] px-3.5 py-2 sm:py-1.5 border border-[#ebebeb] hover:border-red-400 hover:bg-red-50 text-red-600 rounded-xl sm:rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {cancellingId === reserva.id_reserva ? 'Cancelando...' : 'Cancelar reserva'}
                    </button>
                  )}
                </div>

                {/* Reservation Items */}
                <div className="p-6 divide-y divide-[#ebebeb]">
                  {/* 1. Habitaciones / Alojamientos */}
                  {reserva.habitaciones && reserva.habitaciones.length > 0 && (
                    <div className="space-y-4 pb-4">
                      {reserva.habitaciones.map((hab, idx) => (
                        <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-xl bg-red-50 text-[#ff385c] flex items-center justify-center shrink-0">
                              <Bed className="w-5 h-5" />
                            </div>
                            <div>
                              <h4 className="text-[15px] font-bold text-[#222222]">
                                {hab.habitacion?.alojamiento?.nombre_alojamiento || 'Alojamiento'}
                              </h4>
                              <p className="text-[13px] text-[#6a6a6a]">
                                Habitación: {hab.habitacion?.nombre_habitacion || 'Estándar'}
                              </p>
                              <div className="flex items-center gap-2 mt-1 text-xs text-[#222222]">
                                <Calendar className="w-3.5 h-3.5 text-[#6a6a6a]" />
                                <span>
                                  <strong>Llegada:</strong> {hab.fecha_inicio} •{' '}
                                  <strong>Salida:</strong> {hab.fecha_fin} ({hab.cantidad_dias}{' '}
                                  {hab.cantidad_dias === 1 ? 'noche' : 'noches'})
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="text-left sm:text-right shrink-0">
                            <div className="text-xs text-[#6a6a6a]">
                              ${hab.precio_congelado.toLocaleString('es-AR')} × {hab.cantidad_dias} n.
                            </div>
                            <div className="text-[16px] font-bold text-[#222222]">
                              Subtotal: ${hab.subtotal.toLocaleString('es-AR')} ARS
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 2. Eventos */}
                  {reserva.eventos && reserva.eventos.length > 0 && (
                    <div className="space-y-4 py-4">
                      {reserva.eventos.map((ev, idx) => (
                        <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                              <Sparkles className="w-5 h-5" />
                            </div>
                            <div>
                              <h4 className="text-[15px] font-bold text-[#222222]">
                                {ev.evento?.nombre_evento || 'Evento Cultural'}
                              </h4>
                              {ev.evento && (
                                <p className="text-xs text-[#6a6a6a] mt-0.5">
                                  Fecha:{' '}
                                  {new Date(ev.evento.fecha_inicio).toLocaleDateString('es-AR', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                  })}
                                </p>
                              )}
                              <p className="text-xs font-medium text-[#222222] mt-1">
                                Entradas reservadas: {ev.cant_entradas || 'Acceso general'}
                              </p>
                            </div>
                          </div>

                          {ev.evento && (
                            <div className="text-left sm:text-right shrink-0">
                              <div className="text-[16px] font-bold text-[#222222]">
                                {ev.evento.precio === 0
                                  ? 'Gratis'
                                  : `$${(
                                      ev.evento.precio * (ev.cant_entradas || 1)
                                    ).toLocaleString('es-AR')} ARS`}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 3. Restaurantes (Formatted Card) */}
                  {reserva.restaurantes && reserva.restaurantes.length > 0 && (
                    <div className="space-y-4 py-4">
                      {reserva.restaurantes.map((rest, idx) => (
                        <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                              <UtensilsCrossed className="w-5 h-5" />
                            </div>
                            <div>
                              <h4 className="text-[15px] font-bold text-[#222222]">
                                {rest.restaurante?.nombre_resto || 'Restaurante Tradicional'}
                              </h4>
                              {rest.restaurante?.direccion && (
                                <p className="text-xs text-[#6a6a6a] flex items-center gap-1 mt-0.5">
                                  <MapPin className="w-3 h-3 text-[#ff385c]" />
                                  {rest.restaurante.direccion}
                                </p>
                              )}
                              <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-[#222222]">
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5 text-[#6a6a6a]" />
                                  {rest.fecha_reserva}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3.5 h-3.5 text-[#6a6a6a]" />
                                  {rest.hora_reserva} hs
                                </span>
                                <span className="flex items-center gap-1 font-medium">
                                  <Users className="w-3.5 h-3.5 text-[#6a6a6a]" />
                                  {rest.cant_personas} comensales
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="text-left sm:text-right shrink-0">
                            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                              Mesa confirmada
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 4. Circuitos (Formatted Card) */}
                  {reserva.circuitos && reserva.circuitos.length > 0 && (
                    <div className="space-y-4 pt-4">
                      {reserva.circuitos.map((circ, idx) => {
                        const basePrice = circ.circuito?.precio_base || 0;
                        const totalCirc = basePrice * circ.cant_personas;

                        return (
                          <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-start gap-3">
                              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                                <Route className="w-5 h-5" />
                              </div>
                              <div>
                                <h4 className="text-[15px] font-bold text-[#222222]">
                                  {circ.circuito?.nombre || 'Excursión Guiada'}
                                </h4>
                                {circ.circuito?.descripcion && (
                                  <p className="text-xs text-[#6a6a6a] mt-0.5">
                                    {circ.circuito.descripcion}
                                  </p>
                                )}
                                <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-[#222222]">
                                  <span className="flex items-center gap-1">
                                    <Calendar className="w-3.5 h-3.5 text-[#6a6a6a]" />
                                    {circ.fecha_recorrido}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-3.5 h-3.5 text-[#6a6a6a]" />
                                    Salida: {circ.hora_inicio} hs
                                  </span>
                                  <span className="flex items-center gap-1 font-medium">
                                    <Users className="w-3.5 h-3.5 text-[#6a6a6a]" />
                                    {circ.cant_personas} pasajeros
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="text-left sm:text-right shrink-0">
                              <div className="text-xs text-[#6a6a6a]">
                                ${basePrice.toLocaleString('es-AR')} × {circ.cant_personas} pas.
                              </div>
                              <div className="text-[16px] font-bold text-[#222222]">
                                Subtotal: ${totalCirc.toLocaleString('es-AR')} ARS
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Footer: Composite breakdown & Total General de la Reserva */}
                <div className="px-6 py-4 bg-[#fcfcfc] border-t border-[#ebebeb] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-[#6a6a6a]">
                    <span className="font-semibold text-[#222222]">
                      {headerInfo.isComposite ? 'Servicios incluidos:' : 'Servicio:'}
                    </span>
                    <span>{headerInfo.summary}</span>
                  </div>

                  <div className="flex items-baseline gap-2 sm:text-right">
                    <span className="text-xs uppercase font-bold tracking-wider text-[#6a6a6a]">
                      Total general de la reserva:
                    </span>
                    <span className="text-[18px] font-bold text-[#ff385c]">
                      ${totalGeneral.toLocaleString('es-AR')} ARS
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
