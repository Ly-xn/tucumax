import React, { useState } from 'react';
import {
  Heart,
  Star,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Sparkles,
  UtensilsCrossed,
  Compass,
  Route,
} from 'lucide-react';
import {
  AlojamientoRead,
  EventoRead,
  RestauranteRead,
  LugarTuristicoRead,
  CircuitoRead,
} from '../types';
import { useClient } from '../context/ClientContext';

export type ListingType = 'alojamiento' | 'evento' | 'restaurante' | 'lugar' | 'circuito';

interface ListingCardProps {
  item: AlojamientoRead | EventoRead | RestauranteRead | LugarTuristicoRead | CircuitoRead | any;
  type: ListingType;
  onClick: () => void;
}

export const ListingCard: React.FC<ListingCardProps> = ({ item, type, onClick }) => {
  const { isWishlisted, toggleWishlist, showToast } = useClient();
  const [currentImgIndex, setCurrentImgIndex] = useState(0);

  const getItemId = (): number => {
    switch (type) {
      case 'alojamiento':
        return item.id_alojamiento;
      case 'evento':
        return item.id_evento;
      case 'restaurante':
        return item.id_resto;
      case 'lugar':
        return item.id_lugar_turistico;
      case 'circuito':
        return item.id_circuito;
      default:
        return 0;
    }
  };

  const id = getItemId();
  const isFavorite = isWishlisted(id);

  // Extract images
  let images: Array<{ url_img: string; descripcion?: string }> = item.imagenes || [];
  if (type === 'circuito' && (!images || images.length === 0)) {
    // If circuit doesn't have images directly, check if places were loaded
    if (item.lugares && item.lugares.length > 0) {
      images = item.lugares[0].imagenes || [];
    }
  }

  const hasImages = images.length > 0;
  const activeImageUrl = hasImages ? images[currentImgIndex]?.url_img : null;

  // Title & Subtitle & Pricing
  let title = '';
  let subtitle = '';
  let detailLine = '';
  let priceStr: string | null = null;
  let priceSuffix = '';
  const rating: number | null = item.rating ?? null;

  switch (type) {
    case 'alojamiento': {
      const aloj = item as AlojamientoRead;
      title = aloj.nombre_alojamiento;
      subtitle = aloj.direccion;
      detailLine = `${aloj.tipo?.nombre_tipo || 'Alojamiento'} • ${aloj.categoria_estrella}`;
      priceStr = aloj.precio_desde ? `$${aloj.precio_desde.toLocaleString('es-AR')}` : 'Consultar';
      priceSuffix = 'noche';
      break;
    }
    case 'evento': {
      const ev = item as EventoRead;
      title = ev.nombre_evento;
      subtitle = ev.localidad?.nombre_localidad || ev.descripcion;
      detailLine = `${new Date(ev.fecha_inicio).toLocaleDateString('es-AR', {
        day: 'numeric',
        month: 'short',
      })} - ${new Date(ev.fecha_fin).toLocaleDateString('es-AR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })}`;
      priceStr = ev.precio === 0 ? 'Gratis' : `$${ev.precio.toLocaleString('es-AR')}`;
      priceSuffix = ev.precio === 0 ? '' : 'por entrada';
      break;
    }
    case 'restaurante': {
      const resto = item as RestauranteRead;
      title = resto.nombre_resto;
      subtitle = resto.direccion;
      const comidas = resto.tipos_comida?.map((t) => t.nombre).join(', ') || 'Cocina regional';
      const precioRango = resto.caracteristicas?.[0]?.rango_precio || '$$';
      detailLine = `${comidas} • ${precioRango}`;
      priceStr = 'Mesa con reserva previa';
      priceSuffix = '';
      break;
    }
    case 'lugar': {
      const lugar = item as LugarTuristicoRead;
      title = lugar.nombre_lugar;
      subtitle = lugar.direccion;
      detailLine = lugar.horario;
      priceStr = 'Atractivo turístico';
      priceSuffix = '';
      break;
    }
    case 'circuito': {
      const circ = item as CircuitoRead;
      title = circ.nombre;
      subtitle = circ.descripcion;
      detailLine = `Salida: ${circ.hora_inicio} hs`;
      priceStr = `$${circ.precio_base.toLocaleString('es-AR')}`;
      priceSuffix = 'por persona';
      break;
    }
  }

  const isGuestFavorite = rating !== null && rating >= 4.5;

  const handlePrevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentImgIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentImgIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const handleHeartClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleWishlist(id);
    showToast(
      isFavorite ? 'Eliminado de tus favoritos' : 'Guardado en tus favoritos',
      isFavorite ? 'info' : 'success'
    );
  };

  const fallbackImg =
    type === 'restaurante'
      ? 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80'
      : type === 'lugar'
      ? 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80'
      : type === 'circuito'
      ? 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=800&q=80'
      : type === 'evento'
      ? 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80'
      : 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80';

  return (
    <div
      onClick={onClick}
      className="group cursor-pointer flex flex-col transition-all duration-200 select-none"
    >
      {/* 1:1 Image container with 12px border radius */}
      <div className="relative aspect-square w-full rounded-[12px] overflow-hidden bg-[#ebebeb] mb-3">
        <img
          src={activeImageUrl || fallbackImg}
          alt={title}
          className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
          loading="lazy"
          decoding="async"
          onError={(e) => {
            (e.target as HTMLImageElement).src = fallbackImg;
          }}
        />

        {/* Guest Favorite Badge */}
        {isGuestFavorite && (
          <div
            className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs text-[#222222] text-[12px] font-semibold px-3 py-1 rounded-full shadow-xs tracking-tight flex items-center gap-1"
            style={{ boxShadow: '0 2px 4px rgba(0,0,0,0.12)' }}
          >
            <Sparkles className="w-3 h-3 text-[#ff385c]" />
            Favorito
          </div>
        )}

        {/* Entity Type Tag if not guest favorite */}
        {!isGuestFavorite && (
          <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-xs text-[#222222] text-[11px] font-semibold px-2.5 py-0.5 rounded-full shadow-xs flex items-center gap-1">
            {type === 'restaurante' && <UtensilsCrossed className="w-3 h-3 text-[#ff385c]" />}
            {type === 'lugar' && <Compass className="w-3 h-3 text-[#ff385c]" />}
            {type === 'circuito' && <Route className="w-3 h-3 text-[#ff385c]" />}
            {type === 'evento' && <Calendar className="w-3 h-3 text-[#ff385c]" />}
            <span className="capitalize">{type}</span>
          </div>
        )}

        {/* Wishlist Heart Button */}
        <button
          onClick={handleHeartClick}
          aria-label="Guardar en favoritos"
          className="absolute top-2 right-2 w-10 h-10 flex items-center justify-center transition-transform hover:scale-110 active:scale-90"
        >
          <Heart
            className={`w-6 h-6 transition-colors drop-shadow-md ${
              isFavorite
                ? 'fill-[#ff385c] text-[#ff385c]'
                : 'text-white fill-black/25 stroke-[2]'
            }`}
          />
        </button>

        {/* Multi-image carousel */}
        {images.length > 1 && (
          <>
            <button
              onClick={handlePrevImage}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/80 hover:bg-white text-[#222222] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center shadow-sm"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleNextImage}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/80 hover:bg-white text-[#222222] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center shadow-sm"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Pagination dots */}
            <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1">
              {images.slice(0, 5).map((_, idx) => (
                <div
                  key={idx}
                  className={`w-1.5 h-1.5 rounded-full transition-all ${
                    idx === currentImgIndex ? 'bg-white scale-125' : 'bg-white/50'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Metadata */}
      <div className="flex justify-between items-start gap-2">
        <h3 className="text-[14px] font-medium text-[#222222] truncate leading-tight flex-1">
          {title}
        </h3>

        {/* Rating */}
        {rating !== null && (
          <div className="flex items-center gap-1 text-[14px] text-[#222222] shrink-0 font-normal">
            <Star className="w-3.5 h-3.5 fill-[#222222] text-[#222222]" />
            <span>{Number(rating).toFixed(1)}</span>
          </div>
        )}
      </div>

      <p className="text-[14px] text-[#6a6a6a] truncate mt-0.5 font-normal">{subtitle}</p>

      {detailLine && (
        <p className="text-[14px] text-[#6a6a6a] truncate font-normal">{detailLine}</p>
      )}

      {/* Price / Action Line */}
      <div className="mt-1 text-[14px] text-[#222222]">
        <span className="font-semibold text-[#222222]">{priceStr}</span>{' '}
        {priceSuffix && <span className="font-normal text-[#6a6a6a]">{priceSuffix}</span>}
      </div>
    </div>
  );
};
