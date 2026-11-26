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
    <div className="w-full flex flex-col items-center py-5 sm:py-6 px-[16px]">
      {/* Floating Capsule (stacks vertically on mobile, Airbnb capsule on md+) */}
      <div
        className={`w-full max-w-[860px] bg-white rounded-3xl md:rounded-full border p-3 md:p-2 flex flex-col md:flex-row md:items-center transition-all duration-200 ${
          activeSegment ? 'border-[#222222]/40 bg-zinc-50/50' : 'border-[#ebebeb]'
        }`}
        style={{
          boxShadow:
            '0px 0px 0px 1px rgba(0,0,0,0.02), 0px 2px 6px 0px rgba(0,0,0,0.04), 0px 4px 8px 0px rgba(0,0,0,0.08)',
        }}
      >
        {/* Field 1: Búsqueda */}
        <div
          onClick={() => setActiveSegment('where')}
          className={`flex-1 min-w-0 px-3.5 md:px-5 py-2.5 md:py-2 rounded-2xl md:rounded-full cursor-pointer transition-colors relative border-b border-[#ebebeb] md:border-b-0 ${
            activeSegment === 'where' ? 'bg-white shadow-sm' : 'hover:bg-[#f7f7f7]'
          }`}
        >
          <div className="text-[11px] md:text-[12px] font-bold text-[#222222] uppercase tracking-wider flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#ff385c] shrink-0" />
            Búsqueda
          </div>
          <div className="relative flex items-center mt-0.5">
            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              onFocus={() => setActiveSegment('where')}
              onKeyDown={(e) => e.key === 'Enter' && onSearch()}
              placeholder={getPlaceholder()}
              className="w-full min-h-[28px] bg-transparent text-[14px] text-[#222222] placeholder-[#6a6a6a] focus:outline-none truncate pr-6"
            />
            {destination && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setDestination('');
                  onSearch();
                }}
                className="w-6 h-6 rounded-full bg-[#ebebeb] hover:bg-[#c1c1c1] text-[#222222] flex items-center justify-center text-xs shrink-0 cursor-pointer transition-colors"
                title="Borrar texto"
                aria-label="Borrar búsqueda"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Vertical Divider (desktop/tablet) */}
        <div className="hidden md:block w-[1px] h-[32px] bg-[#ebebeb] shrink-0" />

        {/* Field 2: Fechas */}
        <div
          onClick={() => setActiveSegment('when')}
          className={`flex-1 min-w-0 px-3.5 md:px-5 py-2.5 md:py-2 rounded-2xl md:rounded-full cursor-pointer transition-colors relative border-b border-[#ebebeb] md:border-b-0 ${
            activeSegment === 'when' ? 'bg-white shadow-sm' : 'hover:bg-[#f7f7f7]'
          }`}
        >
          <div className="text-[11px] md:text-[12px] font-bold text-[#222222] uppercase tracking-wider flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#ff385c] shrink-0" />
            Fechas
          </div>
          <input
            type="date"
            value={checkInDate}
            onChange={(e) => setCheckInDate(e.target.value)}
            onFocus={() => setActiveSegment('when')}
            className="w-full min-h-[28px] mt-0.5 bg-transparent text-[14px] text-[#222222] placeholder-[#6a6a6a] focus:outline-none cursor-pointer"
          />
        </div>

        {/* Vertical Divider (desktop/tablet) */}
        <div className="hidden md:block w-[1px] h-[32px] bg-[#ebebeb] shrink-0" />

        {/* Field 3: Personas */}
        <div
          onClick={() => setActiveSegment('who')}
          className={`flex-1 min-w-0 px-3.5 md:px-5 py-2.5 md:py-2 rounded-2xl md:rounded-full cursor-pointer transition-colors relative ${
            activeSegment === 'who' ? 'bg-white shadow-sm' : 'hover:bg-[#f7f7f7]'
          }`}
        >
          <div className="text-[11px] md:text-[12px] font-bold text-[#222222] uppercase tracking-wider flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#ff385c] shrink-0" />
            Personas
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-[14px] text-[#222222]">{getGuestLabel()}</span>
            <div className="flex items-center gap-1.5 ml-auto">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setGuestCount(Math.max(1, guestCount - 1));
                }}
                aria-label="Restar persona"
                className="w-[34px] h-[34px] md:w-7 md:h-7 rounded-full border border-[#dddddd] flex items-center justify-center text-sm md:text-xs font-semibold hover:border-[#222222] cursor-pointer"
              >
                -
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setGuestCount(guestCount + 1);
                }}
                aria-label="Sumar persona"
                className="w-[34px] h-[34px] md:w-7 md:h-7 rounded-full border border-[#dddddd] flex items-center justify-center text-sm md:text-xs font-semibold hover:border-[#222222] cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* Action Buttons Row (stacked on mobile with 44px height; circular on desktop md+) */}
        <div className="flex items-center gap-2 pt-2.5 md:pt-0 md:ml-3 shrink-0">
          {hasFilters && (
            <button
              type="button"
              onClick={handleClear}
              title="Limpiar filtros"
              className="min-h-[44px] md:min-h-0 px-3.5 md:px-0 md:w-9 md:h-9 rounded-xl md:rounded-full border border-[#ebebeb] md:border-transparent flex items-center justify-center gap-1.5 text-xs font-semibold text-[#6a6a6a] hover:text-[#222222] hover:bg-[#f7f7f7] cursor-pointer shrink-0"
            >
              <X className="w-[16px] h-[16px]" />
              <span className="md:hidden">Limpiar</span>
            </button>
          )}

          {/* Submit Button in Rausch (full width 44px+ on mobile, 44x44 circle on md+) */}
          <button
            type="button"
            onClick={onSearch}
            className="flex-1 md:flex-none min-h-[44px] md:w-11 md:h-11 md:min-w-[44px] px-5 md:px-0 rounded-xl md:rounded-full bg-[#ff385c] hover:bg-[#e00b41] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all shrink-0 cursor-pointer shadow-sm hover:scale-[1.01] md:hover:scale-105 active:scale-95"
            title="Buscar"
          >
            <Search className="w-[18px] h-[18px] md:w-5 md:h-5 text-white shrink-0" />
            <span className="md:hidden">Buscar</span>
          </button>
        </div>
      </div>

      {/* Suggested destinations chips with smooth horizontal scroll */}
      <div className="flex items-center gap-2 mt-3 overflow-x-auto no-scrollbar max-w-[860px] w-full text-xs text-[#6a6a6a] pb-1">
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
                className={`px-3 py-1.5 min-h-[34px] rounded-full border transition-all shrink-0 cursor-pointer ${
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
