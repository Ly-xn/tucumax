import React, { useState, useEffect } from 'react';
import {
  X,
  Star,
  MapPin,
  Clock,
  Phone,
  Globe,
  UtensilsCrossed,
  AlertCircle,
  ShieldCheck,
  User,
  Layers,
} from 'lucide-react';
import { RestauranteRead, ReservaRead } from '../types';
import { useClient } from '../context/ClientContext';
import { ReviewsSection } from './ReviewsSection';
import * as api from '../services/api';

interface RestaurantDetailModalProps {
  idResto: number;
  onClose: () => void;
  onBookingSuccess: () => void;
  onRatingUpdated?: (newAvg: number, newCount: number) => void;
}

export const RestaurantDetailModal: React.FC<RestaurantDetailModalProps> = ({
  idResto,
  onClose,
  onBookingSuccess,
  onRatingUpdated,
}) => {
  const { currentClient, openAuthModal, showToast } = useClient();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [restaurant, setRestaurant] = useState<RestauranteRead | null>(null);
  const [dynamicRating, setDynamicRating] = useState<number | null>(null);
  const [dynamicCount, setDynamicCount] = useState<number>(0);

  // Booking table state
  const [fechaReserva, setFechaReserva] = useState(() => {
    const today = new Date();
    today.setDate(today.getDate() + 1);
    return today.toISOString().split('T')[0];
  });
  const [horaReserva, setHoraReserva] = useState('21:00:00');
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
      .getRestaurante(idResto)
      .then((data) => {
        if (!isMounted) return;
        setRestaurant(data);
        setDynamicRating(data.rating ?? null);
        setDynamicCount(data.cantidad_resenas ?? 0);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || 'Error al cargar el restaurante.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [idResto]);

  const handleBooking = async () => {
    if (!currentClient) {
      showToast('Por favor iniciá sesión para reservar tu mesa.', 'info');
      openAuthModal('login');
      return;
    }

    if (!restaurant) return;

    setBookingError(null);
    setIsSubmitting(true);

    try {
      const payloadItem = {
        id_resto: restaurant.id_resto,
        cant_personas: cantPersonas,
        fecha_reserva: fechaReserva,
        hora_reserva: horaReserva,
      };

      if (bookingTarget === 'new') {
        await api.createReserva({
          id_cliente: currentClient.id_cliente,
          restaurantes: [payloadItem],
        });
        showToast(`¡Mesa reservada en ${restaurant.nombre_resto}!`, 'success');
      } else {
        await api.addItemToReserva(bookingTarget, {
          restaurantes: [payloadItem],
        });
        showToast(`¡Mesa en ${restaurant.nombre_resto} agregada a tu reserva!`, 'success');
      }

      onBookingSuccess();
    } catch (err: any) {
      console.error('Error reserving restaurant:', err);
      setBookingError(err.message || 'Error al reservar la mesa.');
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
          <p className="text-sm font-medium text-[#222222]">Cargando restaurante...</p>
        </div>
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="bg-white rounded-2xl p-6 max-w-md w-full text-center shadow-xl border border-[#ebebeb]">
          <AlertCircle className="w-10 h-10 text-[#ff385c] mx-auto mb-2" />
          <p className="text-base font-semibold text-[#222222] mb-1">Error al cargar</p>
          <p className="text-xs text-[#6a6a6a] mb-4">{error || 'Restaurante no encontrado'}</p>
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

  const images = restaurant.imagenes || [];
  const mainImage = images[0]?.url_img || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80';
  const thumbImages = images.slice(1, 5);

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
              <UtensilsCrossed className="w-3.5 h-3.5" /> Gastronomía
            </span>
            <span className="text-xs text-[#6a6a6a] truncate">Tucumán</span>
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
              {restaurant.nombre_resto}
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
                <span>{restaurant.direccion}</span>
              </div>
            </div>
          </div>

          {/* Photos Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2 rounded-2xl overflow-hidden h-[220px] sm:h-[320px] md:h-[380px]">
            <div className="md:col-span-2 h-full">
              <img
                src={mainImage}
                alt={restaurant.nombre_resto}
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
                  Sabores y Tradición Tucumana
                </div>
              )}
            </div>
          </div>

          {/* 2-Columns */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-2">
            {/* Left 2 Cols: Details */}
            <div className="lg:col-span-2 space-y-6">
              {/* Schedule and Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 sm:p-5 rounded-2xl bg-[#f7f7f7] border border-[#ebebeb] flex items-center gap-3">
                  <Clock className="w-5 h-5 text-[#ff385c] shrink-0" />
                  <div>
                    <strong className="block text-[#222222]">Horarios de atención:</strong>
                    <span className="text-[#6a6a6a]">{restaurant.horario_atencion}</span>
                  </div>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-[#f7f7f7] border border-[#ebebeb] flex items-center gap-3">
                  <Phone className="w-5 h-5 text-[#ff385c] shrink-0" />
                  <div>
                    <strong className="block text-[#222222]">Teléfono:</strong>
                    <span className="text-[#6a6a6a]">{restaurant.telefono}</span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <h3 className="text-[18px] font-bold text-[#222222] mb-2">Acerca del restaurante</h3>
                <p className="text-[14px] text-[#6a6a6a] leading-relaxed">
                  {restaurant.descripcion}
                </p>
                {restaurant.pagina_web && (
                  <div className="mt-3">
                    <a
                      href={restaurant.pagina_web}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ff385c] hover:underline"
                    >
                      <Globe className="w-3.5 h-3.5" /> Sitio web oficial / Menú online
                    </a>
                  </div>
                )}
              </div>

              {/* Tipos de Comida */}
              {restaurant.tipos_comida && restaurant.tipos_comida.length > 0 && (
                <div>
                  <h3 className="text-[16px] font-bold text-[#222222] mb-3">Especialidades</h3>
                  <div className="flex flex-wrap gap-2">
                    {restaurant.tipos_comida.map((t) => (
                      <span
                        key={t.id_tipo_comida}
                        className="px-3 py-1.5 rounded-full bg-white border border-[#ebebeb] text-xs font-semibold text-[#222222] shadow-2xs"
                      >
                        {t.nombre}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Características & Rango de Precio */}
              {restaurant.caracteristicas && restaurant.caracteristicas.length > 0 && (
                <div>
                  <h3 className="text-[16px] font-bold text-[#222222] mb-3">
                    Características y Ambiente
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {restaurant.caracteristicas.map((c) => (
                      <div
                        key={c.id_caract}
                        className="p-4 sm:p-5 rounded-2xl border border-[#ebebeb] bg-white flex items-center justify-between text-xs"
                      >
                        <span className="text-[#222222] font-semibold">{c.nombre_caract}</span>
                        <span className="px-2.5 py-1 rounded-md bg-[#f7f7f7] font-bold text-[#ff385c]">
                          {c.rango_precio}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Reviews Section */}
              <ReviewsSection
                targetType="restaurante"
                targetId={restaurant.id_resto}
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
                <div className="border-b border-[#ebebeb] pb-4 mb-4">
                  <span className="text-[20px] font-bold text-[#222222]">
                    Reserva tu mesa
                  </span>
                  <p className="text-xs text-[#6a6a6a] mt-0.5">
                    Confirmación sin cargo y prioridad en recepción.
                  </p>
                </div>

                {/* Date Picker */}
                <div className="border border-[#ebebeb] rounded-xl overflow-hidden mb-4">
                  <div className="p-3 border-b border-[#ebebeb] bg-[#f7f7f7]">
                    <label className="block text-[10px] uppercase font-bold text-[#222222] tracking-wider mb-0.5">
                      Fecha de reserva
                    </label>
                    <input
                      type="date"
                      value={fechaReserva}
                      min={new Date().toISOString().split('T')[0]}
                      onChange={(e) => setFechaReserva(e.target.value)}
                      className="w-full text-xs font-medium text-[#222222] bg-transparent focus:outline-none cursor-pointer"
                    />
                  </div>

                  {/* Time Selector */}
                  <div className="p-3 border-b border-[#ebebeb] bg-white">
                    <label className="block text-[10px] uppercase font-bold text-[#222222] tracking-wider mb-0.5">
                      Horario
                    </label>
                    <select
                      value={horaReserva}
                      onChange={(e) => setHoraReserva(e.target.value)}
                      className="w-full text-xs font-medium text-[#222222] bg-transparent focus:outline-none cursor-pointer"
                    >
                      <option value="12:30:00">12:30 hs (Almuerzo)</option>
                      <option value="13:30:00">13:30 hs (Almuerzo)</option>
                      <option value="20:30:00">20:30 hs (Cena)</option>
                      <option value="21:30:00">21:30 hs (Cena)</option>
                      <option value="22:30:00">22:30 hs (Cena)</option>
                    </select>
                  </div>

                  {/* People Count Stepper */}
                  <div className="p-3 flex items-center justify-between bg-white">
                    <div>
                      <div className="text-[10px] uppercase font-bold text-[#222222] tracking-wider">
                        Comensales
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
                        Iniciá sesión para confirmar la mesa a tu nombre.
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
                          name="bookingTargetResto"
                          checked={bookingTarget === 'new'}
                          onChange={() => setBookingTarget('new')}
                          className="accent-[#ff385c]"
                        />
                        <span className="font-semibold">Crear una nueva reserva</span>
                      </label>

                      <label className="flex items-center gap-2 text-xs text-[#222222] cursor-pointer">
                        <input
                          type="radio"
                          name="bookingTargetResto"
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
                      Reservando mesa...
                    </>
                  ) : currentClient ? (
                    bookingTarget === 'new' ? 'Confirmar reserva de mesa' : 'Agregar mesa a esta reserva'
                  ) : (
                    'Ingresar para reservar'
                  )}
                </button>

                <div className="mt-4 pt-3 border-t border-[#ebebeb] flex items-center gap-2 text-[11px] text-[#6a6a6a]">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Reserva directa con el restaurante sin costo de gestión.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
