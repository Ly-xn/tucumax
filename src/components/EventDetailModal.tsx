import React, { useState, useEffect } from 'react';
import {
  X,
  Star,
  MapPin,
  Calendar,
  Clock,
  ShieldCheck,
  Award,
  AlertCircle,
  CreditCard,
  User,
  Layers,
} from 'lucide-react';
import { EventoDetalle, ReservaRead } from '../types';
import { useClient } from '../context/ClientContext';
import { ReviewsSection } from './ReviewsSection';
import * as api from '../services/api';

interface EventDetailModalProps {
  idEvento: number;
  onClose: () => void;
  onBookingSuccess: () => void;
  onRatingUpdated?: (newAvg: number, newCount: number) => void;
}

export const EventDetailModal: React.FC<EventDetailModalProps> = ({
  idEvento,
  onClose,
  onBookingSuccess,
  onRatingUpdated,
}) => {
  const { currentClient, openAuthModal, showToast } = useClient();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [evento, setEvento] = useState<EventoDetalle | null>(null);
  const [dynamicRating, setDynamicRating] = useState<number | null>(null);
  const [dynamicCount, setDynamicCount] = useState<number>(0);

  const [cantEntradas, setCantEntradas] = useState(2);
  const [selectedMedioPago, setSelectedMedioPago] = useState('Tarjeta de crédito');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Composite reservations support
  const [activeReservas, setActiveReservas] = useState<ReservaRead[]>([]);
  const [bookingTarget, setBookingTarget] = useState<'new' | number>('new');

  useEffect(() => {
    if (currentClient) {
      api
        .getReservasCliente(currentClient.id_cliente, false)
        .then((res) => setActiveReservas(res))
        .catch(() => setActiveReservas([]));
    } else {
      setActiveReservas([]);
    }
  }, [currentClient?.id_cliente]);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);

    api
      .getEvento(idEvento)
      .then((data) => {
        if (!isMounted) return;
        setEvento(data);
        setDynamicRating(data.rating ?? null);
        setDynamicCount(data.cantidad_resenas ?? 0);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || 'Error al cargar los detalles del evento.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [idEvento]);

  const handleBooking = async () => {
    if (!currentClient) {
      showToast('Por favor iniciá sesión para confirmar tus entradas.', 'info');
      openAuthModal('login');
      return;
    }

    if (!evento) return;

    setBookingError(null);
    setIsSubmitting(true);

    try {
      const payloadItem = {
        id_evento: evento.id_evento,
        cant_entradas: evento.requiere_entrada ? cantEntradas : undefined,
      };

      if (bookingTarget === 'new') {
        await api.createReserva({
          id_cliente: currentClient.id_cliente,
          eventos: [payloadItem],
        });
        showToast(`¡Reserva confirmada para ${evento.nombre_evento}!`, 'success');
      } else {
        await api.addItemToReserva(bookingTarget, {
          eventos: [payloadItem],
        });
        showToast(`¡Entradas para ${evento.nombre_evento} agregadas a tu reserva!`, 'success');
      }

      onBookingSuccess();
    } catch (err: any) {
      console.error('Error reserving event:', err);
      setBookingError(err.message || 'Error al confirmar la reserva.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRatingUpdated = (newAvg: number, newCount: number) => {
    setDynamicRating(newAvg);
    setDynamicCount(newCount);
    onRatingUpdated?.(newAvg, newCount);
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="bg-white rounded-2xl p-8 flex flex-col items-center gap-3 shadow-xl border border-[#ebebeb]">
          <div className="w-8 h-8 border-3 border-[#ff385c] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-[#222222]">Cargando evento...</p>
        </div>
      </div>
    );
  }

  if (error || !evento) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="bg-white rounded-2xl p-6 max-w-md w-full text-center shadow-xl border border-[#ebebeb]">
          <AlertCircle className="w-10 h-10 text-[#ff385c] mx-auto mb-2" />
          <p className="text-base font-semibold text-[#222222] mb-1">Error al cargar</p>
          <p className="text-xs text-[#6a6a6a] mb-4">{error || 'Evento no encontrado'}</p>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#222222] text-white text-xs font-semibold rounded-lg"
          >
            Cerrar
          </button>
        </div>
      </div>
    );
  }

  const images = evento.imagenes || [];
  const heroImage =
    images[0]?.url_img ||
    'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80';

  const ticketPrice = evento.precio || 0;
  const subtotal = ticketPrice * cantEntradas;
  const serviceFee = ticketPrice > 0 ? Math.round(subtotal * 0.05) : 0;
  const total = subtotal + serviceFee;

  const fechaInicioObj = new Date(evento.fecha_inicio);
  const fechaFinObj = new Date(evento.fecha_fin);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-black/50 overflow-y-auto animate-fade-in">
      <div
        className="bg-white rounded-3xl w-full max-w-4xl my-auto overflow-hidden shadow-2xl border border-[#ebebeb] flex flex-col max-h-[94vh]"
        style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.25)' }}
      >
        {/* Top Sticky Bar */}
        <div className="flex items-center justify-between px-[18px] py-[14px] sm:px-7 sm:py-5 border-b border-[#ebebeb] bg-white sticky top-0 z-20">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#ff385c] bg-red-50 px-3 py-1 rounded-full shrink-0">
              {evento.tipo?.nombre_tipo || 'Evento'}
            </span>
            <span className="text-xs text-[#6a6a6a] truncate">
              {evento.localidad?.nombre_localidad || 'Tucumán'}
            </span>
          </div>

          <button
            onClick={onClose}
            className="w-[44px] h-[44px] sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#222222] hover:bg-gray-100 transition-colors cursor-pointer shrink-0"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto p-[16px] sm:p-6 space-y-6">
          {/* Header Title */}
          <div>
            <h1 className="text-[22px] sm:text-[28px] font-bold text-[#222222] leading-tight">
              {evento.nombre_evento}
            </h1>
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 mt-1.5 text-[14px] text-[#222222]">
              {dynamicRating !== null && dynamicRating !== undefined && (
                <div className="flex items-center gap-1 font-semibold">
                  <Star className="w-[16px] h-[16px] fill-[#222222] text-[#222222]" />
                  <span>{dynamicRating.toFixed(1)}</span>
                  <span className="text-[#6a6a6a] font-normal">
                    ({dynamicCount} {dynamicCount === 1 ? 'reseña' : 'reseñas'})
                  </span>
                </div>
              )}
              <span className="text-[#c1c1c1]">•</span>
              <div className="flex items-center gap-1 text-[#6a6a6a]">
                <MapPin className="w-[16px] h-[16px] text-[#ff385c] shrink-0" />
                <span>{evento.localidad?.nombre_localidad}</span>
              </div>
            </div>
          </div>

          {/* Large Hero Image */}
          <div className="w-full h-[210px] sm:h-[320px] rounded-2xl overflow-hidden bg-[#ebebeb]">
            <img
              src={heroImage}
              alt={evento.nombre_evento}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover"
            />
          </div>

          {/* 2-Columns */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-2">
            {/* Left 2 Cols: Details & Schedule */}
            <div className="lg:col-span-2 space-y-6">
              {/* Date & Time Highlights with generous padding */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#f7f7f7] border border-[#ebebeb] space-y-2.5 text-xs text-[#222222]">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#ff385c]" />
                  <span>
                    <strong>Inicio:</strong>{' '}
                    {fechaInicioObj.toLocaleDateString('es-AR', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}{' '}
                    - {fechaInicioObj.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })} hs
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#ff385c]" />
                  <span>
                    <strong>Cierre:</strong>{' '}
                    {fechaFinObj.toLocaleDateString('es-AR', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}{' '}
                    - {fechaFinObj.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })} hs
                  </span>
                </div>
              </div>

              {/* Description */}
              <div>
                <h3 className="text-[18px] font-bold text-[#222222] mb-2">Acerca del evento</h3>
                <p className="text-[14px] text-[#6a6a6a] leading-relaxed">
                  {evento.descripcion}
                </p>
                {evento.localidad?.descripcion && (
                  <p className="text-[13px] text-[#6a6a6a] mt-2 italic">
                    Localidad: {evento.localidad.nombre_localidad} — {evento.localidad.descripcion}
                  </p>
                )}
              </div>

              {/* Sponsors / Auspiciantes */}
              {evento.sponsors && evento.sponsors.length > 0 && (
                <div>
                  <h3 className="text-[16px] font-bold text-[#222222] mb-3 flex items-center gap-2">
                    <Award className="w-4 h-4 text-[#ff385c]" />
                    Sponsors y Auspiciantes Oficiales
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {evento.sponsors.map((sp) => (
                      <span
                        key={sp.id_sponsor}
                        className="px-3 py-1.5 rounded-full bg-white border border-[#ebebeb] text-xs font-medium text-[#222222]"
                      >
                        {sp.nombre_sponsor}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Reviews Section at bottom */}
              <ReviewsSection
                targetType="evento"
                targetId={evento.id_evento}
                averageRating={dynamicRating}
                totalReviews={dynamicCount}
                onRatingUpdated={handleRatingUpdated}
              />
            </div>

            {/* Right 1 Col: Booking Card */}
            <div className="lg:col-span-1">
              <div
                className="bg-white rounded-2xl border border-[#ebebeb] p-5 sm:p-6 lg:sticky lg:top-6"
                style={{
                  boxShadow:
                    '0 6px 16px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.04)',
                }}
              >
                {/* Price Display */}
                <div className="flex items-baseline justify-between border-b border-[#ebebeb] pb-4 mb-4">
                  <div>
                    <span className="text-[22px] font-bold text-[#222222]">
                      {ticketPrice === 0 ? 'Gratuito' : `$${ticketPrice.toLocaleString('es-AR')}`}
                    </span>
                    {ticketPrice > 0 && <span className="text-[14px] text-[#6a6a6a]"> ARS / entrada</span>}
                  </div>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                      evento.requiere_entrada
                        ? 'bg-[#222222] text-white'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {evento.requiere_entrada ? 'Con entrada' : 'Entrada libre'}
                  </span>
                </div>

                {/* Tickets Counter if requires ticket */}
                {evento.requiere_entrada && (
                  <div className="border border-[#ebebeb] rounded-xl p-3 bg-white mb-4 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] uppercase font-bold text-[#222222] tracking-wider">
                        Cantidad de entradas
                      </div>
                      <div className="text-xs text-[#6a6a6a]">
                        {cantEntradas} {cantEntradas === 1 ? 'entrada' : 'entradas'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCantEntradas(Math.max(1, cantEntradas - 1))}
                        className="w-[36px] h-[36px] sm:w-8 sm:h-8 rounded-full border border-[#dddddd] flex items-center justify-center text-sm font-bold hover:border-[#222222] cursor-pointer"
                      >
                        -
                      </button>
                      <span className="text-sm font-semibold min-w-[20px] text-center">{cantEntradas}</span>
                      <button
                        type="button"
                        onClick={() => setCantEntradas(cantEntradas + 1)}
                        className="w-[36px] h-[36px] sm:w-8 sm:h-8 rounded-full border border-[#dddddd] flex items-center justify-center text-sm font-bold hover:border-[#222222] cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}

                {/* Client info banner (no admin switcher) */}
                <div className="mb-4 p-3 rounded-xl bg-[#f7f7f7] border border-[#ebebeb]">
                  <div className="text-xs font-semibold text-[#222222] flex items-center gap-1.5 mb-1">
                    <User className="w-3.5 h-3.5 text-[#ff385c]" /> Titular:
                  </div>
                  {currentClient ? (
                    <div className="text-xs text-[#222222]">
                      <span className="font-semibold">
                        {currentClient.nombre} {currentClient.apellido}
                      </span>
                      <span className="text-[#6a6a6a] block text-[11px]">
                        {currentClient.emails?.[0]?.email || 'Cliente verificado'}
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <p className="text-xs text-[#6a6a6a]">
                        Iniciá sesión para reservar tus entradas.
                      </p>
                      <button
                        type="button"
                        onClick={() => openAuthModal('login')}
                        className="text-xs font-semibold text-[#ff385c] hover:underline"
                      >
                        Ingresar o crear cuenta →
                      </button>
                    </div>
                  )}
                </div>

                {/* Payment Method selector (if price > 0) */}
                {ticketPrice > 0 && currentClient && (
                  <div className="mb-4">
                    <label className="block text-[11px] font-semibold text-[#222222] mb-1 flex items-center gap-1">
                      <CreditCard className="w-3.5 h-3.5 text-[#6a6a6a]" /> Medio de Pago:
                    </label>
                    <select
                      value={selectedMedioPago}
                      onChange={(e) => setSelectedMedioPago(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border border-[#ebebeb] bg-white text-[#222222] focus:outline-none focus:border-[#222222]"
                    >
                      {currentClient.medios_pago && currentClient.medios_pago.length > 0 ? (
                        currentClient.medios_pago.map((mp) => (
                          <option key={mp.id_medio} value={mp.nombre_metodo}>
                            {mp.nombre_metodo}
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="Tarjeta de crédito">Tarjeta de crédito</option>
                          <option value="Mercado Pago">Mercado Pago</option>
                          <option value="Efectivo / Puerta">Efectivo en puerta</option>
                        </>
                      )}
                    </select>
                  </div>
                )}

                {/* Error Banner */}
                {bookingError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-medium mb-4 flex items-start gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{bookingError}</span>
                  </div>
                )}

                {/* Composite reservation option if client has active reservations */}
                {currentClient && activeReservas.length > 0 && (
                  <div className="mb-4 p-3.5 bg-[#f7f7f7] rounded-xl border border-[#ebebeb] space-y-2">
                    <div className="text-[11px] font-bold text-[#222222] uppercase tracking-wider flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[#ff385c]" />
                      ¿Dónde querés guardar esto?
                    </div>
                    <div className="space-y-1.5">
                      <label className="flex items-center gap-2 text-xs text-[#222222] cursor-pointer">
                        <input
                          type="radio"
                          name="bookingTargetEvento"
                          checked={bookingTarget === 'new'}
                          onChange={() => setBookingTarget('new')}
                          className="accent-[#ff385c]"
                        />
                        <span className="font-semibold">Crear una nueva reserva</span>
                      </label>

                      <label className="flex items-center gap-2 text-xs text-[#222222] cursor-pointer">
                        <input
                          type="radio"
                          name="bookingTargetEvento"
                          checked={bookingTarget !== 'new'}
                          onChange={() => setBookingTarget(activeReservas[0].id_reserva)}
                          className="accent-[#ff385c]"
                        />
                        <span>Agregar a mi Reserva activa existente:</span>
                      </label>

                      {bookingTarget !== 'new' && (
                        <select
                          value={bookingTarget}
                          onChange={(e) => setBookingTarget(Number(e.target.value))}
                          className="w-full mt-1 p-2 bg-white text-xs border border-[#ebebeb] rounded-lg focus:outline-none focus:border-[#222222] cursor-pointer font-medium"
                        >
                          {activeReservas.map((r, i) => {
                            const summary = [];
                            if (r.habitaciones?.length) summary.push(`${r.habitaciones.length} hotel`);
                            if (r.restaurantes?.length) summary.push(`${r.restaurantes.length} restó`);
                            if (r.eventos?.length) summary.push(`${r.eventos.length} evento`);
                            if (r.circuitos?.length) summary.push(`${r.circuitos.length} excursión`);
                            return (
                              <option key={r.id_reserva} value={r.id_reserva}>
                                Viaje / Reserva #{i + 1} ({summary.join(', ') || 'Sin ítems'})
                              </option>
                            );
                          })}
                        </select>
                      )}
                    </div>
                  </div>
                )}

                {/* Action button in Rausch */}
                <button
                  type="button"
                  onClick={handleBooking}
                  disabled={isSubmitting}
                  className="w-full min-h-[48px] py-3.5 bg-[#ff385c] hover:bg-[#e00b41] text-white font-semibold text-[15px] rounded-xl transition-all shadow-md disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 active:scale-98"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Confirmando...
                    </>
                  ) : !currentClient ? (
                    'Ingresar para reservar'
                  ) : bookingTarget !== 'new' ? (
                    'Agregar entradas a esta reserva'
                  ) : evento.requiere_entrada ? (
                    'Reservar entradas'
                  ) : (
                    'Confirmar asistencia'
                  )}
                </button>

                {/* Price Breakdown */}
                {evento.requiere_entrada && ticketPrice > 0 && (
                  <div className="border-t border-[#ebebeb] mt-4 pt-4 space-y-2 text-xs">
                    <div className="flex justify-between text-[#222222]">
                      <span className="text-[#6a6a6a]">
                        ${ticketPrice.toLocaleString('es-AR')} × {cantEntradas} entradas
                      </span>
                      <span>${subtotal.toLocaleString('es-AR')}</span>
                    </div>

                    <div className="flex justify-between text-[#222222]">
                      <span className="text-[#6a6a6a]">Cargo por servicio de ticket</span>
                      <span>${serviceFee.toLocaleString('es-AR')}</span>
                    </div>

                    <div className="flex justify-between text-[14px] font-bold text-[#222222] border-t border-[#ebebeb] pt-3">
                      <span>Total final</span>
                      <span>${total.toLocaleString('es-AR')} ARS</span>
                    </div>
                  </div>
                )}

                <div className="mt-4 pt-3 border-t border-[#ebebeb] flex items-center gap-2 text-[11px] text-[#6a6a6a]">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Entradas oficiales válidas para el ingreso directo.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
