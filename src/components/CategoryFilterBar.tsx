import React from 'react';
import {
  Building2,
  Home,
  Tent,
  Hotel,
  Sparkles,
  UtensilsCrossed,
  Music,
  HeartHandshake,
  Wifi,
  Waves,
  Coffee,
  Car,
  Wind,
  Flame,
  Salad,
  Route,
  Trees,
  Landmark,
} from 'lucide-react';
import {
  TipoAlojamientoRead,
  TipoEventoRead,
  TipoComidaRead,
  CaracteristicaRestoRead,
  ServicioRead,
} from '../types';
import { MainNavView } from './Navbar';

interface CategoryFilterBarProps {
  mode: MainNavView;
  tiposAlojamiento: TipoAlojamientoRead[];
  tiposEvento: TipoEventoRead[];
  tiposComida: TipoComidaRead[];
  caracteristicasResto: CaracteristicaRestoRead[];
  servicios: ServicioRead[];
  selectedTipo: number | null;
  setSelectedTipo: (id: number | null) => void;
  selectedServicio: number | null;
  setSelectedServicio: (id: number | null) => void;
  selectedCaract: number | null;
  setSelectedCaract: (id: number | null) => void;
}

export const CategoryFilterBar: React.FC<CategoryFilterBarProps> = ({
  mode,
  tiposAlojamiento,
  tiposEvento,
  tiposComida,
  caracteristicasResto,
  servicios,
  selectedTipo,
  setSelectedTipo,
  selectedServicio,
  setSelectedServicio,
  selectedCaract,
  setSelectedCaract,
}) => {
  const getAccommodationIcon = (nombre: string) => {
    const n = nombre.toLowerCase();
    if (n.includes('hotel')) return <Hotel className="w-5 h-5" />;
    if (n.includes('cabaña') || n.includes('casa')) return <Home className="w-5 h-5" />;
    if (n.includes('hostel')) return <Tent className="w-5 h-5" />;
    return <Building2 className="w-5 h-5" />;
  };

  const getEventIcon = (nombre: string) => {
    const n = nombre.toLowerCase();
    if (n.includes('gastron')) return <UtensilsCrossed className="w-5 h-5" />;
    if (n.includes('music') || n.includes('festival')) return <Music className="w-5 h-5" />;
    if (n.includes('popular') || n.includes('pacha')) return <HeartHandshake className="w-5 h-5" />;
    return <Sparkles className="w-5 h-5" />;
  };

  const getFoodIcon = (nombre: string) => {
    const n = nombre.toLowerCase();
    if (n.includes('parrilla')) return <Flame className="w-5 h-5" />;
    if (n.includes('vegetariana')) return <Salad className="w-5 h-5" />;
    if (n.includes('empanada') || n.includes('regional')) return <UtensilsCrossed className="w-5 h-5" />;
    return <Sparkles className="w-5 h-5" />;
  };

  const getServiceIcon = (nombre: string) => {
    const n = nombre.toLowerCase();
    if (n.includes('wi-fi') || n.includes('wifi')) return <Wifi className="w-3.5 h-3.5" />;
    if (n.includes('pileta') || n.includes('piscina')) return <Waves className="w-3.5 h-3.5" />;
    if (n.includes('desayuno')) return <Coffee className="w-3.5 h-3.5" />;
    if (n.includes('estacionamiento')) return <Car className="w-3.5 h-3.5" />;
    if (n.includes('aire')) return <Wind className="w-3.5 h-3.5" />;
    return null;
  };

  if (mode === 'reservas' || mode === 'consultas') return null;

  return (
    <div className="w-full bg-white border-b border-[#ebebeb] px-[16px] sm:px-[24px] lg:px-[40px] py-3">
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 min-w-0">
        {/* Category Icons Row */}
        <div className="flex items-center gap-5 sm:gap-6 overflow-x-auto pb-1 w-full md:w-auto max-w-full no-scrollbar min-w-0">
          <button
            onClick={() => {
              setSelectedTipo(null);
              setSelectedServicio(null);
              setSelectedCaract(null);
            }}
            className={`flex flex-col items-center gap-1.5 pb-2 border-b-2 transition-all cursor-pointer whitespace-nowrap min-w-[60px] ${
              selectedTipo === null && selectedServicio === null && selectedCaract === null
                ? 'border-[#222222] text-[#222222] font-semibold'
                : 'border-transparent text-[#6a6a6a] hover:text-[#222222] hover:border-[#ebebeb]'
            }`}
          >
            <Sparkles className="w-5 h-5" />
            <span className="text-[12px]">Todos</span>
          </button>

          {mode === 'alojamientos' &&
            tiposAlojamiento.map((tipo) => {
              const isActive = selectedTipo === tipo.id_tipo_alojamiento;
              return (
                <button
                  key={tipo.id_tipo_alojamiento}
                  onClick={() => setSelectedTipo(isActive ? null : tipo.id_tipo_alojamiento)}
                  className={`flex flex-col items-center gap-1.5 pb-2 border-b-2 transition-all cursor-pointer whitespace-nowrap min-w-[60px] ${
                    isActive
                      ? 'border-[#222222] text-[#222222] font-semibold'
                      : 'border-transparent text-[#6a6a6a] hover:text-[#222222] hover:border-[#ebebeb]'
                  }`}
                >
                  {getAccommodationIcon(tipo.nombre_tipo)}
                  <span className="text-[12px]">{tipo.nombre_tipo}</span>
                </button>
              );
            })}

          {mode === 'restaurantes' &&
            tiposComida.map((tipo) => {
              const isActive = selectedTipo === tipo.id_tipo_comida;
              return (
                <button
                  key={tipo.id_tipo_comida}
                  onClick={() => setSelectedTipo(isActive ? null : tipo.id_tipo_comida)}
                  className={`flex flex-col items-center gap-1.5 pb-2 border-b-2 transition-all cursor-pointer whitespace-nowrap min-w-[60px] ${
                    isActive
                      ? 'border-[#222222] text-[#222222] font-semibold'
                      : 'border-transparent text-[#6a6a6a] hover:text-[#222222] hover:border-[#ebebeb]'
                  }`}
                >
                  {getFoodIcon(tipo.nombre)}
                  <span className="text-[12px]">{tipo.nombre}</span>
                </button>
              );
            })}

          {mode === 'lugares' && (
            <>
              <button
                type="button"
                onClick={() => setSelectedTipo(selectedTipo === 1 ? null : 1)}
                className={`flex flex-col items-center gap-1.5 pb-2 border-b-2 transition-all cursor-pointer whitespace-nowrap min-w-[60px] ${
                  selectedTipo === 1
                    ? 'border-[#222222] text-[#222222] font-semibold'
                    : 'border-transparent text-[#6a6a6a] hover:text-[#222222] hover:border-[#ebebeb]'
                }`}
              >
                <Landmark className="w-5 h-5" />
                <span className="text-[12px]">Históricos</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedTipo(selectedTipo === 2 ? null : 2)}
                className={`flex flex-col items-center gap-1.5 pb-2 border-b-2 transition-all cursor-pointer whitespace-nowrap min-w-[60px] ${
                  selectedTipo === 2
                    ? 'border-[#222222] text-[#222222] font-semibold'
                    : 'border-transparent text-[#6a6a6a] hover:text-[#222222] hover:border-[#ebebeb]'
                }`}
              >
                <Trees className="w-5 h-5" />
                <span className="text-[12px]">Naturaleza</span>
              </button>
            </>
          )}

          {mode === 'circuitos' && (
            <div className="flex items-center gap-2 text-xs text-[#6a6a6a] py-1">
              <Route className="w-[16px] h-[16px] text-[#ff385c] shrink-0" />
              <span>Explorá las mejores rutas y excursiones guiadas con salidas semanales</span>
            </div>
          )}

          {mode === 'eventos' &&
            tiposEvento.map((tipo) => {
              const isActive = selectedTipo === tipo.id_tipo_evento;
              return (
                <button
                  key={tipo.id_tipo_evento}
                  onClick={() => setSelectedTipo(isActive ? null : tipo.id_tipo_evento)}
                  className={`flex flex-col items-center gap-1.5 pb-2 border-b-2 transition-all cursor-pointer whitespace-nowrap min-w-[60px] ${
                    isActive
                      ? 'border-[#222222] text-[#222222] font-semibold'
                      : 'border-transparent text-[#6a6a6a] hover:text-[#222222] hover:border-[#ebebeb]'
                  }`}
                >
                  {getEventIcon(tipo.nombre_tipo)}
                  <span className="text-[12px]">{tipo.nombre_tipo}</span>
                </button>
              );
            })}
        </div>

        {/* Secondary chips for Alojamientos */}
        {mode === 'alojamientos' && servicios.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-full pb-1 min-w-0">
            <span className="text-[11px] uppercase tracking-wider text-[#6a6a6a] font-semibold shrink-0">
              Servicios:
            </span>
            {servicios.map((srv) => {
              const isSelected = selectedServicio === srv.id_servicio;
              return (
                <button
                  key={srv.id_servicio}
                  onClick={() => setSelectedServicio(isSelected ? null : srv.id_servicio)}
                  className={`px-3 py-1.5 min-h-[36px] rounded-full text-xs font-medium border flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-[#222222] text-white border-[#222222]'
                      : 'bg-white border-[#ebebeb] hover:border-[#c1c1c1] text-[#222222]'
                  }`}
                >
                  {getServiceIcon(srv.nombre_servicio)}
                  {srv.nombre_servicio}
                </button>
              );
            })}
          </div>
        )}

        {/* Secondary chips for Restaurantes: Características */}
        {mode === 'restaurantes' && caracteristicasResto.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-full pb-1 min-w-0">
            <span className="text-[11px] uppercase tracking-wider text-[#6a6a6a] font-semibold shrink-0">
              Filtro:
            </span>
            {caracteristicasResto.map((c) => {
              const isSelected = selectedCaract === c.id_caract;
              return (
                <button
                  key={c.id_caract}
                  onClick={() => setSelectedCaract(isSelected ? null : c.id_caract)}
                  className={`px-3 py-1.5 min-h-[36px] rounded-full text-xs font-medium border flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-[#222222] text-white border-[#222222]'
                      : 'bg-white border-[#ebebeb] hover:border-[#c1c1c1] text-[#222222]'
                  }`}
                >
                  <span>{c.nombre_caract}</span>
                  <span className="opacity-75 font-bold">({c.rango_precio})</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
