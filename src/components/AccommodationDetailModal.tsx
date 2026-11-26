import React, { useState, useEffect } from 'react';
import {
  X,
  Star,
  MapPin,
  Clock,
  Wifi,
  Waves,
  Coffee,
  Car,
  Wind,
  Check,
  AlertCircle,
  CreditCard,
  User,
  ShieldCheck,
  Layers,
} from 'lucide-react';
import { AlojamientoDetalle, HabitacionRead, ReservaRead } from '../types';
import { useClient } from '../context/ClientContext';
import { ReviewsSection } from './ReviewsSection';
import * as api from '../services/api';

interface AccommodationDetailModalProps {
  idAlojamiento: number;
  onClose: () => void;
  onBookingSuccess: () => void;
  onRatingUpdated?: (newAvg: number, newCount: number) => void;
}

export const AccommodationDetailModal: React.FC<AccommodationDetailModalProps> = ({
  idAlojamiento,
  onClose,
  onBookingSuccess,
  onRatingUpdated,
}) => {
  const { currentClient, openAuthModal, showToast } = useClient();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [alojamiento, setAlojamiento] = useState<AlojamientoDetalle | null>(null);
  const [dynamicRating, setDynamicRating] = useState<number | null>(null);
  const [dynamicCount, setDynamicCount] = useState<number>(0);

  // Booking state
  const [selectedHabitacion, setSelectedHabitacion] = useState<HabitacionRead | null>(null);
  const [fechaInicio, setFechaInicio] = useState(() => {
    const today = new Date();
    today.setDate(today.getDate() + 1);
    return today.toISOString().split('T')[0];
  });
  const [cantidadDias, setCantidadDias] = useState(2);
  const [selectedMedioPago, setSelectedMedioPago] = useState<string>('Tarjeta de crédito');

  // Availability checking with cache to prevent laggy re-renders and repeated calls
  const availCache = React.useRef<Record<string, number>>({});
  const [isCheckingAvail, setIsCheckingAvail] = useState(false);
  const [unidadesLibres, setUnidadesLibres] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Composite reservations support: add to existing active reservation or create new
  const [activeReservas, setActiveReservas] = useState<ReservaRead[]>([]);
  const [bookingTarget, setBookingTarget] = useState<'new' | number>('new');

  useEffect(() => {
    if (currentClient) {
      api
        .getReservasCliente(currentClient.id_cliente, false)
        .then((res) => {
          setActiveReservas(res);
        })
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
      .getAlojamiento(idAlojamiento)
      .then((data) => {
        if (!isMounted) return;
        setAlojamiento(data);
        setDynamicRating(data.rating ?? null);
        setDynamicCount(data.cantidad_resenas ?? 0);
        if (data.habitaciones && data.habitaciones.length > 0) {
          setSelectedHabitacion(data.habitaciones[0]);
          setUnidadesLibres(data.habitaciones[0].stock);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || 'Error al cargar los detalles del alojamiento.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [idAlojamiento]);

  // Check availability smoothly with cache when room or dates change
  useEffect(() => {
    if (!selectedHabitacion || !fechaInicio || cantidadDias < 1) return;

    const cacheKey = `${selectedHabitacion.id_habitacion}_${fechaInicio}_${cantidadDias}`;
    if (availCache.current[cacheKey] !== undefined) {
      setUnidadesLibres(availCache.current[cacheKey]);
      return;
    }

    let isMounted = true;
    setIsCheckingAvail(true);
    api
      .checkDisponibilidad(selectedHabitacion.id_habitacion, fechaInicio, cantidadDias)
      .then((res) => {
        if (!isMounted) return;
        availCache.current[cacheKey] = res.unidades_libres;
        setUnidadesLibres(res.unidades_libres);
      })
      .catch(() => {
        if (!isMounted) return;
        availCache.current[cacheKey] = selectedHabitacion.stock;
        setUnidadesLibres(selectedHabitacion.stock);
      })
      .finally(() => {
        if (isMounted) setIsCheckingAvail(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedHabitacion?.id_habitacion, fechaInicio, cantidadDias]);

  const handleBooking = async () => {
    if (!currentClient) {
      showToast('Por favor iniciá sesión para confirmar tu reserva.', 'info');
      openAuthModal('login');
      return;
    }

    if (!selectedHabitacion) {
      setBookingError('Por favor seleccioná una habitación.');
      return;
    }

    if (unidadesLibres !== null && unidadesLibres < 1) {
      setBookingError('No hay disponibilidad para esta habitación en las fechas seleccionadas.');
      return;
    }

    setBookingError(null);
    setIsSubmitting(true);

    try {
      const payloadItem = {
        id_habitacion: selectedHabitacion.id_habitacion,
        fecha_inicio: fechaInicio,
        cantidad_dias: cantidadDias,
      };

      if (bookingTarget === 'new') {
        await api.createReserva({
          id_cliente: currentClient.id_cliente,
          habitaciones: [payloadItem],
        });
        showToast(`¡Reserva creada en ${alojamiento?.nombre_alojamiento}!`, 'success');
      } else {
        await api.addItemToReserva(bookingTarget, {
          habitaciones: [payloadItem],
        });
        showToast(`¡Habitación agregada con éxito a tu reserva!`, 'success');
      }

      onBookingSuccess();
    } catch (err: any) {
      console.error('Error creating booking:', err);
      setBookingError(err.message || 'Error al procesar la reserva.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRatingUpdated = (newAvg: number, newCount: number) => {
    setDynamicRating(newAvg);
    setDynamicCount(newCount);
    onRatingUpdated?.(newAvg, newCount);
  };

  const getServiceIcon = (nombre: string) => {
    const n = nombre.toLowerCase();
    if (n.includes('wi-fi') || n.includes('wifi')) return <Wifi className="w-4 h-4" />;
    if (n.includes('pileta') || n.includes('piscina')) return <Waves className="w-4 h-4" />;
    if (n.includes('desayuno')) return <Coffee className="w-4 h-4" />;
    if (n.includes('estacionamiento')) return <Car className="w-4 h-4" />;
    if (n.includes('aire')) return <Wind className="w-4 h-4" />;
    return <Check className="w-4 h-4" />;
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="bg-white rounded-2xl p-8 flex flex-col items-center gap-3 shadow-xl border border-[#ebebeb]">
          <div className="w-8 h-8 border-3 border-[#ff385c] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-[#222222]">Cargando alojamiento...</p>
        </div>
      </div>
    );
  }

  if (error || !alojamiento) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="bg-white rounded-2xl p-6 max-w-md w-full text-center shadow-xl border border-[#ebebeb]">
          <AlertCircle className="w-10 h-10 text-[#ff385c] mx-auto mb-2" />
          <p className="text-base font-semibold text-[#222222] mb-1">Error al cargar</p>
          <p className="text-xs text-[#6a6a6a] mb-4">{error || 'Alojamiento no encontrado'}</p>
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

  const roomPrice = selectedHabitacion?.precio_actual || alojamiento.precio_desde || 0;
  const subtotal = roomPrice * cantidadDias;
  const serviceFee = Math.round(subtotal * 0.05);
  const total = subtotal + serviceFee;

  const images = alojamiento.imagenes || [];
  const mainImage = images[0]?.url_img || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80';
  const thumbImages = images.slice(1, 5);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-black/50 overflow-y-auto animate-fade-in">
      <div
        className="bg-white rounded-3xl w-full max-w-5xl my-auto overflow-hidden shadow-2xl border border-[#ebebeb] flex flex-col max-h-[94vh]"
        style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.25)' }}
      >
        {/* Top Sticky Bar with Close button */}
        <div className="flex items-center justify-between px-[18px] py-[14px] sm:px-7 sm:py-5 border-b border-[#ebebeb] bg-white sticky top-0 z-20">
          <div className="flex items-center gap-2 min-w-0 truncate">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#ff385c] bg-red-50 px-3 py-1 rounded-full shrink-0">
              {alojamiento.tipo?.nombre_tipo || 'Alojamiento'}
            </span>
            <span className="text-xs text-[#6a6a6a] truncate">{alojamiento.categoria_estrella}</span>
          </div>

          <button
            onClick={onClose}
            className="w-[44px] h-[44px] sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#222222] hover:bg-gray-100 transition-colors cursor-pointer shrink-0"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Content */}
        <div className="overflow-y-auto p-[16px] sm:p-6 space-y-6">
          {/* Title and Ratings Header */}
          <div>
            <h1 className="text-[22px] sm:text-[28px] font-bold text-[#222222] leading-tight">
              {alojamiento.nombre_alojamiento}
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
                <span>{alojamiento.direccion}</span>
              </div>
            </div>
          </div>

          {/* Photo Gallery (Airbnb Grid Style) */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2 rounded-2xl overflow-hidden h-[220px] sm:h-[320px] md:h-[400px]">
            <div className="md:col-span-2 h-full">
              <img
                src={mainImage}
                alt={alojamiento.nombre_alojamiento}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover hover:brightness-95 transition-all"
              />
            </div>
            <div className="hidden md:grid md:col-span-2 grid-cols-2 gap-2 h-full">
              {thumbImages.map((img, idx) => (
                <div key={idx} className="h-full overflow-hidden">
                  <img
                    src={img.url_img}
                    alt={img.descripcion || `Foto ${idx + 2}`}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                </div>
              ))}
              {thumbImages.length < 4 && (
                <div className="h-full bg-[#f7f7f7] flex items-center justify-center text-xs text-[#6a6a6a] font-medium p-4 text-center">
                  Tucumax Experiencia Verificada
                </div>
              )}
            </div>
          </div>

          {/* Main 2-Column Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-4">
            {/* Left 2 Cols: Details & Rooms */}
            <div className="lg:col-span-2 space-y-6">
              {/* Check-in info card with generous padding */}
              <div className="p-[16px] sm:p-5 rounded-2xl bg-[#f7f7f7] border border-[#ebebeb] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#222222]">
                <div className="flex items-center gap-2">
                  <Clock className="w-[16px] h-[16px] text-[#ff385c] shrink-0" />
                  <span>
                    <strong>Check-in:</strong> {alojamiento.check_in} hs •{' '}
                    <strong>Check-out:</strong> {alojamiento.check_out} hs
                  </span>
                </div>
                <span className="text-[#6a6a6a]">{alojamiento.horario_atencion}</span>
              </div>

              {/* Servicios incluidos del Alojamiento */}
              <div>
                <h3 className="text-[18px] font-bold text-[#222222] mb-3">
                  Lo que este lugar ofrece
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {alojamiento.servicios && alojamiento.servicios.length > 0 ? (
                    alojamiento.servicios.map((srv) => (
                      <div
                        key={srv.id_servicio}
                        className="flex items-center gap-2.5 p-[14px] rounded-2xl border border-[#ebebeb] bg-white text-[13px] text-[#222222]"
                      >
                        <div className="text-[#ff385c]">{getServiceIcon(srv.nombre_servicio)}</div>
                        <span>{srv.nombre_servicio}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-[#6a6a6a]">Consulte servicios en recepción.</p>
                  )}
                </div>
              </div>

              {/* Habitaciones disponibles selector with generous padding and horizontal alignment */}
              <div>
                <h3 className="text-[18px] font-bold text-[#222222] mb-1">
                  Elegí tu habitación
                </h3>
                <p className="text-xs text-[#6a6a6a] mb-4">
                  Seleccioná la opción que mejor se adapte a tu estadía:
                </p>

                <div className="space-y-4">
                  {alojamiento.habitaciones && alojamiento.habitaciones.length > 0 ? (
                    alojamiento.habitaciones.map((hab) => {
                      const isSelected = selectedHabitacion?.id_habitacion === hab.id_habitacion;
                      return (
                        <div
                          key={hab.id_habitacion}
                          onClick={() => setSelectedHabitacion(hab)}
                          className={`p-5 sm:p-6 rounded-2xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'border-[#222222] bg-[#f7f7f7] shadow-sm ring-1 ring-[#222222]'
                              : 'border-[#ebebeb] hover:border-[#c1c1c1] bg-white'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            {/* Left Column: Room Info */}
                            <div className="space-y-2 flex-1 pr-0 sm:pr-4">
                              <div className="flex flex-wrap items-center gap-2.5">
                                <span className="text-[16px] font-bold text-[#222222]">
                                  {hab.nombre_habitacion}
                                </span>
                                <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-white border border-[#ebebeb] text-[#6a6a6a]">
                                  {hab.stock} disponibles
                                </span>
                              </div>
                              <p className="text-[13px] text-[#6a6a6a] leading-relaxed">
                                {hab.descripcion}
                              </p>

                              {/* Included Room Services */}
                              {hab.servicios && hab.servicios.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                  {hab.servicios.map((s) => (
                                    <span
                                      key={s.id_servicio}
                                      className="text-[11px] bg-white border border-[#ebebeb] px-2.5 py-1 rounded-md text-[#222222] flex items-center gap-1 font-medium"
                                    >
                                      {getServiceIcon(s.nombre_servicio)}
                                      {s.nombre_servicio}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* Right Column: Price & Selection Radio centered vertically */}
                            <div className="flex sm:flex-col items-center justify-between sm:justify-center sm:items-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#ebebeb]">
                              <div className="text-left sm:text-right">
                                <div className="text-[18px] font-bold text-[#222222] leading-tight">
                                  ${hab.precio_actual.toLocaleString('es-AR')}
                                </div>
                                <div className="text-[12px] text-[#6a6a6a]">por noche</div>
                              </div>

                              <div className="flex items-center">
                                <div
                                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                                    isSelected
                                      ? 'border-[#222222] bg-[#222222]'
                                      : 'border-[#c1c1c1] bg-white'
                                  }`}
                                >
                                  {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-white" />}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-xs text-[#6a6a6a]">No hay habitaciones cargadas.</p>
                  )}
                </div>
              </div>

              {/* Reviews Section at bottom */}
              <ReviewsSection
                targetType="alojamiento"
                targetId={alojamiento.id_alojamiento}
                averageRating={dynamicRating}
                totalReviews={dynamicCount}
                onRatingUpdated={handleRatingUpdated}
              />
            </div>

            {/* Right 1 Col: Airbnb Sticky Booking Card */}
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
                      ${roomPrice.toLocaleString('es-AR')}
                    </span>
                    <span className="text-[14px] text-[#6a6a6a]"> ARS / noche</span>
                  </div>
                  {alojamiento.rating && (
                    <div className="flex items-center gap-1 text-xs font-semibold">
                      <Star className="w-3.5 h-3.5 fill-[#222222] text-[#222222]" />
                      <span>{alojamiento.rating.toFixed(1)}</span>
                    </div>
                  )}
                </div>

                {/* Date & Nights Selector Box */}
                <div className="border border-[#ebebeb] rounded-xl overflow-hidden mb-4">
                  <div className="p-3 border-b border-[#ebebeb] bg-[#f7f7f7]">
                    <label className="block text-[10px] uppercase font-bold text-[#222222] tracking-wider mb-0.5">
                      Fecha de llegada
                    </label>
                    <input
                      type="date"
                      value={fechaInicio}
                      min={new Date().toISOString().split('T')[0]}
                      onChange={(e) => setFechaInicio(e.target.value)}
                      className="w-full text-xs font-medium text-[#222222] bg-transparent focus:outline-none cursor-pointer"
                    />
                  </div>

                  <div className="p-3 flex items-center justify-between bg-white">
                    <div>
                      <div className="text-[10px] uppercase font-bold text-[#222222] tracking-wider">
                        Cantidad de noches
                      </div>
                      <div className="text-xs text-[#6a6a6a]">
                        {cantidadDias} {cantidadDias === 1 ? 'noche' : 'noches'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCantidadDias(Math.max(1, cantidadDias - 1))}
                        className="w-[36px] h-[36px] sm:w-8 sm:h-8 rounded-full border border-[#dddddd] flex items-center justify-center text-sm font-bold hover:border-[#222222] cursor-pointer"
                      >
                        -
                      </button>
                      <span className="text-sm font-semibold min-w-[20px] text-center">{cantidadDias}</span>
                      <button
                        type="button"
                        onClick={() => setCantidadDias(cantidadDias + 1)}
                        className="w-[36px] h-[36px] sm:w-8 sm:h-8 rounded-full border border-[#dddddd] flex items-center justify-center text-sm font-bold hover:border-[#222222] cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {/* Real-time Availability status */}
                <div className="mb-4">
                  {isCheckingAvail ? (
                    <div className="text-[11px] text-[#6a6a6a] flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                      Verificando disponibilidad...
                    </div>
                  ) : unidadesLibres !== null ? (
                    unidadesLibres > 0 ? (
                      <div className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>¡Disponible! Quedan {unidadesLibres} habitaciones para estas fechas.</span>
                      </div>
                    ) : (
                      <div className="text-[11px] font-medium text-red-600 bg-red-50 px-3 py-1.5 rounded-lg flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                        <span>Sin disponibilidad para las fechas seleccionadas.</span>
                      </div>
                    )
                  ) : null}
                </div>

                {/* Client info banner (no admin switcher button) */}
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
                        Iniciá sesión para confirmar la reserva a tu nombre.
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

                {/* Payment Method selector */}
                {currentClient && (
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
                          <option value="Transferencia Bancaria">Transferencia Bancaria</option>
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
                          name="bookingTargetAloj"
                          checked={bookingTarget === 'new'}
                          onChange={() => setBookingTarget('new')}
                          className="accent-[#ff385c]"
                        />
                        <span className="font-semibold">Crear una nueva reserva</span>
                      </label>

                      <label className="flex items-center gap-2 text-xs text-[#222222] cursor-pointer">
                        <input
                          type="radio"
                          name="bookingTargetAloj"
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

                {/* Action Reserve Button in Rausch */}
                <button
                  type="button"
                  onClick={handleBooking}
                  disabled={isSubmitting || (unidadesLibres !== null && unidadesLibres < 1)}
                  className="w-full min-h-[48px] py-3.5 bg-[#ff385c] hover:bg-[#e00b41] text-white font-semibold text-[15px] rounded-xl transition-all shadow-md disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 active:scale-98"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Procesando reserva...
                    </>
                  ) : currentClient ? (
                    bookingTarget === 'new' ? 'Reservar ahora' : 'Agregar a esta reserva'
                  ) : (
                    'Ingresar para reservar'
                  )}
                </button>

                <p className="text-center text-[11px] text-[#6a6a6a] mt-2">
                  No se te cobrará nada todavía
                </p>

                {/* Price Breakdown Table */}
                <div className="border-t border-[#ebebeb] mt-4 pt-4 space-y-2 text-xs">
                  <div className="flex justify-between text-[#222222]">
                    <span className="underline decoration-dotted text-[#6a6a6a]">
                      ${roomPrice.toLocaleString('es-AR')} × {cantidadDias} noches
                    </span>
                    <span>${subtotal.toLocaleString('es-AR')}</span>
                  </div>

                  <div className="flex justify-between text-[#222222]">
                    <span className="underline decoration-dotted text-[#6a6a6a]">
                      Tarifa de servicio Tucumax
                    </span>
                    <span>${serviceFee.toLocaleString('es-AR')}</span>
                  </div>

                  <div className="flex justify-between text-[14px] font-bold text-[#222222] border-t border-[#ebebeb] pt-3">
                    <span>Total final</span>
                    <span>${total.toLocaleString('es-AR')} ARS</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#ebebeb] flex items-center gap-2 text-[11px] text-[#6a6a6a]">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Reserva garantizada con precio congelado oficial.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
