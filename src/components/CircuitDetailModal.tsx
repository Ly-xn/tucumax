import React, { useState, useEffect } from 'react';
import {
  X,
  MapPin,
  Clock,
  Compass,
  ShieldCheck,
  AlertCircle,
  User,
  Layers,
} from 'lucide-react';
import { CircuitoDetalle, ReservaRead } from '../types';
import { useClient } from '../context/ClientContext';
import * as api from '../services/api';

interface CircuitDetailModalProps {
  idCircuito: number;
  onClose: () => void;
  onBookingSuccess: () => void;
}

export const CircuitDetailModal: React.FC<CircuitDetailModalProps> = ({
  idCircuito,
  onClose,
  onBookingSuccess,
}) => {
  const { currentClient, openAuthModal, showToast } = useClient();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [circuito, setCircuito] = useState<CircuitoDetalle | null>(null);

  // Booking state
  const [fechaRecorrido, setFechaRecorrido] = useState(() => {
    const today = new Date();
    today.setDate(today.getDate() + 2);
    return today.toISOString().split('T')[0];
  });
  const [horaInicio, setHoraInicio] = useState('09:00:00');
  const [cantPersonas, setCantPersonas] = useState(2);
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
      .getCircuito(idCircuito)
      .then((data) => {
        if (!isMounted) return;
        setCircuito(data);
        if (data.hora_inicio) setHoraInicio(data.hora_inicio);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || 'Error al cargar el circuito.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [idCircuito]);

  const handleBooking = async () => {
    if (!currentClient) {
      showToast('Por favor iniciá sesión para reservar el circuito.', 'info');
      openAuthModal('login');
      return;
    }

    if (!circuito) return;

    setBookingError(null);
    setIsSubmitting(true);

    try {
      const payloadItem = {
        id_circuito: circuito.id_circuito,
        fecha_recorrido: fechaRecorrido,
        cant_personas: cantPersonas,
        hora_inicio: horaInicio,
      };

      if (bookingTarget === 'new') {
        await api.createReserva({
          id_cliente: currentClient.id_cliente,
          circuitos: [payloadItem],
        });
        showToast(`¡Circuito ${circuito.nombre} reservado con éxito!`, 'success');
      } else {
        await api.addItemToReserva(bookingTarget, {
          circuitos: [payloadItem],
        });
        showToast(`¡${circuito.nombre} agregado con éxito a tu reserva!`, 'success');
      }

      onBookingSuccess();
    } catch (err: any) {
      console.error('Error reserving circuit:', err);
      setBookingError(err.message || 'Error al confirmar el circuito.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="bg-white rounded-2xl p-8 flex flex-col items-center gap-3 shadow-xl border border-[#ebebeb]">
          <div className="w-8 h-8 border-3 border-[#ff385c] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-[#222222]">Cargando circuito turístico...</p>
        </div>
      </div>
    );
  }

  if (error || !circuito) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="bg-white rounded-2xl p-6 max-w-md w-full text-center shadow-xl border border-[#ebebeb]">
          <AlertCircle className="w-10 h-10 text-[#ff385c] mx-auto mb-2" />
          <p className="text-base font-semibold text-[#222222] mb-1">Error al cargar</p>
          <p className="text-xs text-[#6a6a6a] mb-4">{error || 'Circuito no encontrado'}</p>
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

  const subtotal = circuito.precio_base * cantPersonas;
  const serviceFee = Math.round(subtotal * 0.05);
  const total = subtotal + serviceFee;

  // Use photos from included places for the hero banner
  const placesImages: string[] = [];
  circuito.lugares.forEach((l) => {
    l.imagenes?.forEach((img) => {
      if (img.url_img) placesImages.push(img.url_img);
    });
  });

  const mainImage =
    placesImages[0] ||
    'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&q=80';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-black/50 overflow-y-auto animate-fade-in">
      <div
        className="bg-white rounded-3xl w-full max-w-5xl my-auto overflow-hidden shadow-2xl border border-[#ebebeb] flex flex-col max-h-[94vh]"
        style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.25)' }}
      >
        {/* Top Sticky Bar */}
        <div className="flex items-center justify-between px-[18px] py-[14px] sm:px-7 sm:py-5 border-b border-[#ebebeb] bg-white sticky top-0 z-20">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#ff385c] bg-red-50 px-3 py-1 rounded-full flex items-center gap-1.5 shrink-0">
              <Compass className="w-3.5 h-3.5" /> Circuito Turístico Guiado
            </span>
            <span className="text-xs text-[#6a6a6a] truncate hidden sm:inline">Tucumán</span>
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
              {circuito.nombre}
            </h1>
            <p className="text-[14px] text-[#6a6a6a] mt-1">{circuito.descripcion}</p>
          </div>

          {/* Hero Banner */}
          <div className="w-full h-[210px] sm:h-[320px] rounded-2xl overflow-hidden bg-[#ebebeb] relative">
            <img
              src={mainImage}
              alt={circuito.nombre}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-4 left-4 bg-white/95 px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#222222] shadow-sm flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-[#ff385c]" /> Salida habitual: {circuito.hora_inicio} hs
            </div>
          </div>

          {/* 2-Columns */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-2">
            {/* Left 2 Cols: Itinerary */}
            <div className="lg:col-span-2 space-y-6">
              <div>
                <h3 className="text-[18px] font-bold text-[#222222] mb-1">
                  Itinerario del recorrido ({circuito.lugares.length} paradas)
                </h3>
                <p className="text-xs text-[#6a6a6a] mb-4">
                  Lugares turísticos emblemáticos incluidos en esta excursión:
                </p>

                <div className="space-y-4">
                  {circuito.lugares.map((lugar, index) => {
                    const lugarImg =
                      lugar.imagenes?.[0]?.url_img ||
                      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=400&q=80';

                    return (
                      <div
                        key={lugar.id_lugar_turistico}
                        className="p-5 rounded-2xl border border-[#ebebeb] bg-white flex flex-col sm:flex-row items-start sm:items-center gap-4 hover:border-[#c1c1c1] transition-colors"
                      >
                        {/* Thumbnail */}
                        <div className="w-full sm:w-28 h-24 rounded-xl overflow-hidden bg-[#ebebeb] shrink-0">
                          <img
                            src={lugarImg}
                            alt={lugar.nombre_lugar}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        </div>

                        {/* Details */}
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-[#ff385c] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                              {index + 1}
                            </span>
                            <h4 className="text-[15px] font-bold text-[#222222]">
                              {lugar.nombre_lugar}
                            </h4>
                          </div>

                          <div className="flex items-center gap-1 text-xs text-[#6a6a6a]">
                            <MapPin className="w-3.5 h-3.5 text-[#ff385c]" />
                            <span>{lugar.direccion}</span>
                          </div>

                          <p className="text-xs text-[#6a6a6a] line-clamp-2">
                            {lugar.descripcion}
                          </p>

                          <div className="text-[11px] text-[#222222] font-medium pt-0.5">
                            Horario habitual: {lugar.horario}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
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
                <div className="flex items-baseline justify-between border-b border-[#ebebeb] pb-4 mb-4">
                  <div>
                    <span className="text-[22px] font-bold text-[#222222]">
                      ${circuito.precio_base.toLocaleString('es-AR')}
                    </span>
                    <span className="text-[14px] text-[#6a6a6a]"> ARS / persona</span>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800">
                    Circuito Activo
                  </span>
                </div>

                {/* Tour Date & Time */}
                <div className="border border-[#ebebeb] rounded-xl overflow-hidden mb-4">
                  <div className="p-3 border-b border-[#ebebeb] bg-[#f7f7f7]">
                    <label className="block text-[10px] uppercase font-bold text-[#222222] tracking-wider mb-0.5">
                      Fecha del recorrido
                    </label>
                    <input
                      type="date"
                      value={fechaRecorrido}
                      min={new Date().toISOString().split('T')[0]}
                      onChange={(e) => setFechaRecorrido(e.target.value)}
                      className="w-full text-xs font-medium text-[#222222] bg-transparent focus:outline-none cursor-pointer"
                    />
                  </div>

                  <div className="p-3 border-b border-[#ebebeb] bg-white">
                    <label className="block text-[10px] uppercase font-bold text-[#222222] tracking-wider mb-0.5">
                      Hora de salida
                    </label>
                    <input
                      type="time"
                      value={horaInicio}
                      onChange={(e) => setHoraInicio(e.target.value)}
                      className="w-full text-xs font-medium text-[#222222] bg-transparent focus:outline-none cursor-pointer"
                    />
                  </div>

                  {/* Passengers Counter */}
                  <div className="p-3 flex items-center justify-between bg-white">
                    <div>
                      <div className="text-[10px] uppercase font-bold text-[#222222] tracking-wider">
                        Pasajeros
                      </div>
                      <div className="text-xs text-[#6a6a6a]">
                        {cantPersonas} {cantPersonas === 1 ? 'persona' : 'personas'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCantPersonas(Math.max(1, cantPersonas - 1))}
                        className="w-[36px] h-[36px] sm:w-8 sm:h-8 rounded-full border border-[#dddddd] flex items-center justify-center text-sm font-bold hover:border-[#222222] cursor-pointer"
                      >
                        -
                      </button>
                      <span className="text-sm font-semibold min-w-[20px] text-center">{cantPersonas}</span>
                      <button
                        type="button"
                        onClick={() => setCantPersonas(cantPersonas + 1)}
                        className="w-[36px] h-[36px] sm:w-8 sm:h-8 rounded-full border border-[#dddddd] flex items-center justify-center text-sm font-bold hover:border-[#222222] cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {/* Client info */}
                <div className="mb-4 p-3 rounded-xl bg-[#f7f7f7] border border-[#ebebeb]">
                  <div className="text-xs font-semibold text-[#222222] flex items-center gap-1.5 mb-1">
                    <User className="w-3.5 h-3.5 text-[#ff385c]" /> Titular de la reserva:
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
                        Iniciá sesión para confirmar el circuito a tu nombre.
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
                          name="bookingTargetCirc"
                          checked={bookingTarget === 'new'}
                          onChange={() => setBookingTarget('new')}
                          className="accent-[#ff385c]"
                        />
                        <span className="font-semibold">Crear una nueva reserva</span>
                      </label>

                      <label className="flex items-center gap-2 text-xs text-[#222222] cursor-pointer">
                        <input
                          type="radio"
                          name="bookingTargetCirc"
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

                {/* Action button */}
                <button
                  type="button"
                  onClick={handleBooking}
                  disabled={isSubmitting}
                  className="w-full min-h-[48px] py-3.5 bg-[#ff385c] hover:bg-[#e00b41] text-white font-semibold text-[15px] rounded-xl transition-all shadow-md disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 active:scale-98"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Reservando excursión...
                    </>
                  ) : !currentClient ? (
                    'Ingresar para reservar'
                  ) : bookingTarget !== 'new' ? (
                    'Agregar excursión a esta reserva'
                  ) : (
                    'Reservar excursión'
                  )}
                </button>

                {/* Price Breakdown */}
                <div className="border-t border-[#ebebeb] mt-4 pt-4 space-y-2 text-xs">
                  <div className="flex justify-between text-[#222222]">
                    <span className="text-[#6a6a6a]">
                      ${circuito.precio_base.toLocaleString('es-AR')} × {cantPersonas} pasajeros
                    </span>
                    <span>${subtotal.toLocaleString('es-AR')}</span>
                  </div>

                  <div className="flex justify-between text-[#222222]">
                    <span className="text-[#6a6a6a]">Seguro de viaje y tasas</span>
                    <span>${serviceFee.toLocaleString('es-AR')}</span>
                  </div>

                  <div className="flex justify-between text-[14px] font-bold text-[#222222] border-t border-[#ebebeb] pt-3">
                    <span>Total final</span>
                    <span>${total.toLocaleString('es-AR')} ARS</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#ebebeb] flex items-center gap-2 text-[11px] text-[#6a6a6a]">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Guías profesionales matriculados y traslados incluidos.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
