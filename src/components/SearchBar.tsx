import React, { useState } from 'react';
import { Search, MapPin, Calendar, Users, X } from 'lucide-react';
import { MainNavView } from './Navbar';

interface SearchBarProps {
  mode: MainNavView;
  destination: string;
  setDestination: (val: string) => void;
  checkInDate: string;
  setCheckInDate: (val: string) => void;
  guestCount: number;
  setGuestCount: (val: number) => void;
  onSearch: () => void;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  mode,
  destination,
  setDestination,
  checkInDate,
  setCheckInDate,
  guestCount,
  setGuestCount,
  onSearch,
}) => {
  const [activeSegment, setActiveSegment] = useState<'where' | 'when' | 'who' | null>(null);

  const handleClear = () => {
    setDestination('');
    setCheckInDate('');
    setGuestCount(1);
    setActiveSegment(null);
    onSearch();
  };

  const hasFilters = destination || checkInDate || guestCount > 1;

  const getPlaceholder = () => {
    switch (mode) {
      case 'alojamientos':
        return 'Destino o nombre de alojamiento';
      case 'restaurantes':
        return 'Restaurante, peña o cocina (ej. 1812, Popey...)';
      case 'lugares':
        return 'Lugar turístico (ej. Casa Histórica, Quilmes...)';
      case 'circuitos':
        return 'Circuito o excursión (ej. Valles, Sierras...)';
      case 'eventos':
        return 'Evento o fiesta nacional (ej. Empanada, Queso...)';
      default:
        return 'Buscar en Tucumán';
    }
  };

  const getGuestLabel = () => {
    switch (mode) {
      case 'eventos':
        return guestCount === 1 ? '1 entrada' : `${guestCount} entradas`;
      case 'restaurantes':
        return guestCount === 1 ? '1 comensal' : `${guestCount} comensales`;
      case 'circuitos':
        return guestCount === 1 ? '1 pasajero' : `${guestCount} pasajeros`;
      default:
        return guestCount === 1 ? '1 huésped' : `${guestCount} huéspedes`;
    }
  };

  return (
    <div className="w-full flex flex-col items-center py-6 px-4">
      {/* Floating Capsule (Airbnb style) */}
      <div
        className={`w-full max-w-[860px] bg-white rounded-full border p-2 flex items-center transition-all duration-200 ${
          activeSegment ? 'border-[#222222]/40 bg-zinc-50/50' : 'border-[#ebebeb]'
        }`}
        style={{
          boxShadow:
            '0px 0px 0px 1px rgba(0,0,0,0.02), 0px 2px 6px 0px rgba(0,0,0,0.04), 0px 4px 8px 0px rgba(0,0,0,0.08)',
        }}
      >
        {/* Field 1: Dónde */}
        <div
          onClick={() => setActiveSegment('where')}
          className={`flex-1 px-5 py-2 rounded-full cursor-pointer transition-colors relative ${
            activeSegment === 'where' ? 'bg-white shadow-sm' : 'hover:bg-[#f7f7f7]'
          }`}
        >
          <div className="text-[12px] font-bold text-[#222222] uppercase tracking-wider flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#ff385c]" />
            Búsqueda
          </div>
          <div className="relative flex items-center">
            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              onFocus={() => setActiveSegment('where')}
              onKeyDown={(e) => e.key === 'Enter' && onSearch()}
              placeholder={getPlaceholder()}
              className="w-full bg-transparent text-[14px] text-[#222222] placeholder-[#6a6a6a] focus:outline-none truncate pr-6"
            />
            {destination && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setDestination('');
                  onSearch();
                }}
                className="w-5 h-5 rounded-full bg-[#ebebeb] hover:bg-[#c1c1c1] text-[#222222] flex items-center justify-center text-xs shrink-0 cursor-pointer transition-colors"
                title="Borrar texto"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Vertical Divider */}
        <div className="w-[1px] h-8 bg-[#ebebeb]" />

        {/* Field 2: Fechas */}
        <div
          onClick={() => setActiveSegment('when')}
          className={`flex-1 px-5 py-2 rounded-full cursor-pointer transition-colors relative ${
            activeSegment === 'when' ? 'bg-white shadow-sm' : 'hover:bg-[#f7f7f7]'
          }`}
        >
          <div className="text-[12px] font-bold text-[#222222] uppercase tracking-wider flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#ff385c]" />
            Fechas
          </div>
          <input
            type="date"
            value={checkInDate}
            onChange={(e) => setCheckInDate(e.target.value)}
            onFocus={() => setActiveSegment('when')}
            className="w-full bg-transparent text-[14px] text-[#222222] placeholder-[#6a6a6a] focus:outline-none cursor-pointer"
          />
        </div>

        {/* Vertical Divider */}
        <div className="w-[1px] h-8 bg-[#ebebeb]" />

        {/* Field 3: Personas */}
        <div
          onClick={() => setActiveSegment('who')}
          className={`flex-1 px-5 py-2 rounded-full cursor-pointer transition-colors relative ${
            activeSegment === 'who' ? 'bg-white shadow-sm' : 'hover:bg-[#f7f7f7]'
          }`}
        >
          <div className="text-[12px] font-bold text-[#222222] uppercase tracking-wider flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#ff385c]" />
            Personas
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[14px] text-[#222222]">{getGuestLabel()}</span>
            <div className="flex items-center gap-1 ml-auto">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setGuestCount(Math.max(1, guestCount - 1));
                }}
                className="w-6 h-6 rounded-full border border-[#ebebeb] flex items-center justify-center text-xs hover:border-[#222222] cursor-pointer"
              >
                -
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setGuestCount(guestCount + 1);
                }}
                className="w-6 h-6 rounded-full border border-[#ebebeb] flex items-center justify-center text-xs hover:border-[#222222] cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* Clear button if active filters */}
        {hasFilters && (
          <button
            onClick={handleClear}
            title="Limpiar filtros"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#6a6a6a] hover:text-[#222222] hover:bg-[#f7f7f7] mr-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* Circular Submit Button in Rausch (44px x 44px with clear ml-4 separation) */}
        <button
          onClick={onSearch}
          className="w-11 h-11 min-w-[44px] min-h-[44px] ml-4 rounded-full bg-[#ff385c] hover:bg-[#e00b41] text-white flex items-center justify-center transition-all shrink-0 cursor-pointer shadow-sm hover:scale-105 active:scale-95"
          title="Buscar"
        >
          <Search className="w-5 h-5 text-white" />
        </button>
      </div>

      {/* Suggested destinations chips with toggle behavior */}
      <div className="flex items-center gap-2 mt-3 overflow-x-auto max-w-[860px] w-full text-xs text-[#6a6a6a]">
        <span className="font-semibold text-[#222222] shrink-0">Destinos sugeridos:</span>
        {['San Miguel de Tucumán', 'Tafí del Valle', 'Yerba Buena', 'Famaillá', 'Amaicha del Valle'].map(
          (dest) => {
            const isSelected = destination.toLowerCase().trim() === dest.toLowerCase().trim();
            return (
              <button
                key={dest}
                type="button"
                onClick={() => {
                  if (isSelected) {
                    setDestination('');
                  } else {
                    setDestination(dest);
                  }
                  onSearch();
                }}
                className={`px-3 py-1 rounded-full border transition-all shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-[#222222] text-white border-[#222222]'
                    : 'bg-white border-[#ebebeb] hover:border-[#c1c1c1] text-[#222222]'
                }`}
              >
                {dest}
              </button>
            );
          }
        )}
      </div>
    </div>
  );
};
