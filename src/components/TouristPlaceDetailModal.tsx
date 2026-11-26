import React, { useState, useEffect } from 'react';
import {
  X,
  Star,
  MapPin,
  Clock,
  Compass,
  Tag,
  AlertCircle,
  Route,
} from 'lucide-react';
import { LugarTuristicoDetalle } from '../types';
import { ReviewsSection } from './ReviewsSection';
import * as api from '../services/api';

interface TouristPlaceDetailModalProps {
  idLugar: number;
  onClose: () => void;
  onSelectCircuito?: (idCircuito: number) => void;
  onRatingUpdated?: (newAvg: number, newCount: number) => void;
}

export const TouristPlaceDetailModal: React.FC<TouristPlaceDetailModalProps> = ({
  idLugar,
  onClose,
  onSelectCircuito,
  onRatingUpdated,
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lugar, setLugar] = useState<LugarTuristicoDetalle | null>(null);
  const [dynamicRating, setDynamicRating] = useState<number | null>(null);
  const [dynamicCount, setDynamicCount] = useState<number>(0);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);

    api
      .getLugarTuristico(idLugar)
      .then((data) => {
        if (!isMounted) return;
        setLugar(data);
        setDynamicRating(data.rating ?? null);
        setDynamicCount(data.cantidad_resenas ?? 0);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || 'Error al cargar el lugar turístico.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [idLugar]);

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
          <p className="text-sm font-medium text-[#222222]">Cargando lugar turístico...</p>
        </div>
      </div>
    );
  }

  if (error || !lugar) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="bg-white rounded-2xl p-6 max-w-md w-full text-center shadow-xl border border-[#ebebeb]">
          <AlertCircle className="w-10 h-10 text-[#ff385c] mx-auto mb-2" />
          <p className="text-base font-semibold text-[#222222] mb-1">Error al cargar</p>
          <p className="text-xs text-[#6a6a6a] mb-4">{error || 'Lugar no encontrado'}</p>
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

  const images = lugar.imagenes || [];
  const heroImage =
    images[0]?.url_img ||
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-black/50 overflow-y-auto animate-fade-in">
      <div
        className="bg-white rounded-3xl w-full max-w-4xl my-auto overflow-hidden shadow-2xl border border-[#ebebeb] flex flex-col max-h-[94vh]"
        style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.25)' }}
      >
        {/* Top Sticky Bar */}
        <div className="flex items-center justify-between px-[18px] py-[14px] sm:px-7 sm:py-5 border-b border-[#ebebeb] bg-white sticky top-0 z-20">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#ff385c] bg-red-50 px-3 py-1 rounded-full flex items-center gap-1.5 shrink-0">
              <Compass className="w-3.5 h-3.5" /> Punto de Interés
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
              {lugar.nombre_lugar}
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
                <span>{lugar.direccion}</span>
              </div>
            </div>
          </div>

          {/* Hero Image */}
          <div className="w-full h-[210px] sm:h-[340px] rounded-2xl overflow-hidden bg-[#ebebeb]">
            <img
              src={heroImage}
              alt={lugar.nombre_lugar}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover"
            />
          </div>

          {/* Information & Schedule */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 sm:p-5 rounded-2xl bg-[#f7f7f7] border border-[#ebebeb] flex items-center gap-3">
              <Clock className="w-5 h-5 text-[#ff385c] shrink-0" />
              <div>
                <strong className="block text-xs font-semibold text-[#222222]">Horarios de visita:</strong>
                <span className="text-xs text-[#6a6a6a]">{lugar.horario}</span>
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-[#f7f7f7] border border-[#ebebeb] flex items-center gap-3">
              <MapPin className="w-5 h-5 text-[#ff385c] shrink-0" />
              <div>
                <strong className="block text-xs font-semibold text-[#222222]">Ubicación exacta:</strong>
                <span className="text-xs text-[#6a6a6a]">
                  Lat: {Number(lugar.latitud).toFixed(4)}, Lon: {Number(lugar.longitud).toFixed(4)}
                </span>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-[18px] font-bold text-[#222222] mb-2">Sobre este atractivo</h3>
            <p className="text-[14px] text-[#6a6a6a] leading-relaxed">
              {lugar.descripcion}
            </p>
          </div>

          {/* Actividades en este lugar */}
          <div>
            <h3 className="text-[18px] font-bold text-[#222222] mb-3 flex items-center gap-2">
              <Tag className="w-4 h-4 text-[#ff385c]" />
              Actividades disponibles
            </h3>
            {lugar.actividades && lugar.actividades.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {lugar.actividades.map((act) => (
                  <div
                    key={act.id_actividad}
                    className="p-5 rounded-2xl border border-[#ebebeb] bg-white space-y-2 hover:border-[#c1c1c1] transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-[14px] font-bold text-[#222222]">
                        {act.nombre_actividad}
                      </h4>
                      <span
                        className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                          act.requiere_entrada
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {act.requiere_entrada ? 'Requiere entrada' : 'Gratuito'}
                      </span>
                    </div>
                    <p className="text-xs text-[#6a6a6a] leading-relaxed">
                      {act.descripcion}
                    </p>
                    <div className="pt-1 text-xs font-semibold text-[#222222]">
                      {act.precio > 0 ? `$${act.precio.toLocaleString('es-AR')} ARS` : 'Sin costo'}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#6a6a6a]">
                Punto de visita libre y contemplación paisajística.
              </p>
            )}
          </div>

          {/* Circuitos que recorren este lugar */}
          {lugar.circuitos && lugar.circuitos.length > 0 && (
            <div>
              <h3 className="text-[18px] font-bold text-[#222222] mb-3 flex items-center gap-2">
                <Route className="w-4 h-4 text-[#ff385c]" />
                Circuitos turísticos que visitan este lugar
              </h3>
              <div className="space-y-3">
                {lugar.circuitos.map((circ) => (
                    <div
                      key={circ.id_circuito}
                      className="p-[16px] sm:p-5 rounded-2xl border border-[#ebebeb] bg-white flex flex-col sm:flex-row sm:items-center justify-between hover:border-[#222222] transition-colors gap-3"
                    >
                      <div>
                        <h4 className="text-[14px] font-bold text-[#222222]">{circ.nombre}</h4>
                        <p className="text-xs text-[#6a6a6a] mt-0.5">{circ.descripcion}</p>
                      </div>
                      <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#ebebeb]">
                        <span className="text-xs font-bold text-[#222222] block">
                          Desde ${circ.precio_base.toLocaleString('es-AR')}
                        </span>
                        {onSelectCircuito && (
                          <button
                            onClick={() => {
                              onClose();
                              onSelectCircuito(circ.id_circuito);
                            }}
                            className="min-h-[44px] sm:min-h-0 px-3 sm:px-0 py-1.5 sm:py-0 rounded-lg bg-rose-50 sm:bg-transparent text-xs font-semibold text-[#ff385c] hover:underline cursor-pointer"
                          >
                            Ver circuito →
                          </button>
                        )}
                      </div>
                    </div>
                ))}
              </div>
            </div>
          )}

          {/* Reviews Section */}
          <ReviewsSection
            targetType="lugar"
            targetId={lugar.id_lugar_turistico}
            averageRating={dynamicRating}
            totalReviews={dynamicCount}
            onRatingUpdated={handleRatingUpdated}
          />
        </div>
      </div>
    </div>
  );
};
