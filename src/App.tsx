import React, { useState, useEffect, useCallback } from 'react';
import { Navbar, MainNavView } from './components/Navbar';
import { SearchBar } from './components/SearchBar';
import { CategoryFilterBar } from './components/CategoryFilterBar';
import { ListingCard } from './components/ListingCard';
import { AccommodationDetailModal } from './components/AccommodationDetailModal';
import { RestaurantDetailModal } from './components/RestaurantDetailModal';
import { TouristPlaceDetailModal } from './components/TouristPlaceDetailModal';
import { CircuitDetailModal } from './components/CircuitDetailModal';
import { EventDetailModal } from './components/EventDetailModal';
import { AuthModal } from './components/AuthModal';
import { ProfileModal } from './components/ProfileModal';
import { MyBookingsView } from './components/MyBookingsView';
import { ConsultasPanelView } from './components/ConsultasPanelView';
import { ToastContainer } from './components/ToastContainer';
import { Footer } from './components/Footer';
import { useClient } from './context/ClientContext';
import * as api from './services/api';
import {
  AlojamientoRead,
  EventoRead,
  RestauranteRead,
  LugarTuristicoRead,
  CircuitoRead,
  TipoAlojamientoRead,
  TipoEventoRead,
  TipoComidaRead,
  CaracteristicaRestoRead,
  ServicioRead,
} from './types';
import { Compass, AlertCircle, RefreshCw } from 'lucide-react';

export const App: React.FC = () => {
  const { currentClient } = useClient();

  // Navigation view
  const [activeView, setActiveView] = useState<MainNavView>('alojamientos');

  // Catalogs
  const [tiposAlojamiento, setTiposAlojamiento] = useState<TipoAlojamientoRead[]>([]);
  const [tiposEvento, setTiposEvento] = useState<TipoEventoRead[]>([]);
  const [tiposComida, setTiposComida] = useState<TipoComidaRead[]>([]);
  const [caracteristicasResto, setCaracteristicasResto] = useState<CaracteristicaRestoRead[]>([]);
  const [servicios, setServicios] = useState<ServicioRead[]>([]);

  // Search & Filter state
  const [destination, setDestination] = useState('');
  const [checkInDate, setCheckInDate] = useState('');
  const [guestCount, setGuestCount] = useState(1);
  const [selectedTipo, setSelectedTipo] = useState<number | null>(null);
  const [selectedServicio, setSelectedServicio] = useState<number | null>(null);
  const [selectedCaract, setSelectedCaract] = useState<number | null>(null);

  // Data lists
  const [alojamientos, setAlojamientos] = useState<AlojamientoRead[]>([]);
  const [restaurantes, setRestaurantes] = useState<RestauranteRead[]>([]);
  const [lugares, setLugares] = useState<LugarTuristicoRead[]>([]);
  const [circuitos, setCircuitos] = useState<CircuitoRead[]>([]);
  const [eventos, setEventos] = useState<EventoRead[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Modals
  const [selectedAlojamientoId, setSelectedAlojamientoId] = useState<number | null>(null);
  const [selectedRestauranteId, setSelectedRestauranteId] = useState<number | null>(null);
  const [selectedLugarId, setSelectedLugarId] = useState<number | null>(null);
  const [selectedCircuitoId, setSelectedCircuitoId] = useState<number | null>(null);
  const [selectedEventoId, setSelectedEventoId] = useState<number | null>(null);

  // Active reservations count for current client
  const [reservasCount, setReservasCount] = useState<number>(0);

  // Load catalogs on mount
  useEffect(() => {
    Promise.all([
      api.getTiposAlojamiento().catch(() => []),
      api.getTiposEvento().catch(() => []),
      api.getTiposComida().catch(() => []),
      api.getCaracteristicasResto().catch(() => []),
      api.getServicios().catch(() => []),
    ]).then(([tiposA, tiposE, tiposC, caractR, srvs]) => {
      setTiposAlojamiento(tiposA);
      setTiposEvento(tiposE);
      setTiposComida(tiposC);
      setCaracteristicasResto(caractR);
      setServicios(srvs);
    });
  }, []);

  const updateReservasCount = useCallback(() => {
    if (!currentClient) {
      setReservasCount(0);
      return;
    }
    api
      .getReservasCliente(currentClient.id_cliente, false)
      .then((data) => setReservasCount(data.length))
      .catch(() => setReservasCount(0));
  }, [currentClient]);

  useEffect(() => {
    updateReservasCount();
  }, [updateReservasCount]);

  // Fetch functions
  const fetchData = useCallback(async () => {
    if (activeView === 'reservas' || activeView === 'consultas') return;

    setIsLoading(true);
    setFetchError(null);
    try {
      if (activeView === 'alojamientos') {
        const data = await api.getAlojamientos({
          q: destination.trim() || undefined,
          id_tipo_alojamiento: selectedTipo || undefined,
          id_servicio: selectedServicio || undefined,
        });
        setAlojamientos(data);
      } else if (activeView === 'restaurantes') {
        const data = await api.getRestaurantes({
          q: destination.trim() || undefined,
          id_tipo_comida: selectedTipo || undefined,
          id_caract: selectedCaract || undefined,
        });
        setRestaurantes(data);
      } else if (activeView === 'lugares') {
        let data = await api.getLugaresTuristicos({
          q: destination.trim() || undefined,
        });

        // Keyword-based category filter: 1 = Históricos, 2 = Naturaleza
        if (selectedTipo === 1) {
          const historicosKeywords = [
            'históri',
            'histor',
            'museo',
            'iglesia',
            'ruina',
            'independencia',
            'monumento',
            'cultura',
            'sagrada',
            'catedral',
            'cabildo',
          ];
          data = data.filter((l) => {
            const text = `${l.nombre_lugar} ${l.descripcion} ${l.direccion}`.toLowerCase();
            return historicosKeywords.some((k) => text.includes(k));
          });
        } else if (selectedTipo === 2) {
          const naturalezaKeywords = [
            'parque',
            'cerro',
            'río',
            'rio',
            'valle',
            'reserva',
            'quebrada',
            'dique',
            'embalse',
            'cascada',
            'sendero',
            'selva',
            'yungas',
            'sierra',
            'mirador',
            'paisaje',
          ];
          data = data.filter((l) => {
            const text = `${l.nombre_lugar} ${l.descripcion} ${l.direccion}`.toLowerCase();
            return naturalezaKeywords.some((k) => text.includes(k));
          });
        }
        setLugares(data);
      } else if (activeView === 'circuitos') {
        const data = await api.getCircuitos({
          q: destination.trim() || undefined,
        });
        setCircuitos(data);
      } else if (activeView === 'eventos') {
        let data = await api.getEventos({
          q: destination.trim() || undefined,
          id_tipo_evento: selectedTipo || undefined,
          desde: checkInDate || undefined,
        });

        // Resilient search by name, description, and locality
        if (destination.trim()) {
          const qNorm = destination.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          data = data.filter((ev) => {
            const text = `${ev.nombre_evento} ${ev.descripcion} ${ev.localidad?.nombre_localidad || ''}`
              .toLowerCase()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '');
            return text.includes(qNorm);
          });
        }
        setEventos(data);
      }
    } catch (err: any) {
      console.error(`Error fetching ${activeView}:`, err);
      setFetchError(err.message || `Error al obtener datos de ${activeView}.`);
    } finally {
      setIsLoading(false);
    }
  }, [activeView, destination, selectedTipo, selectedServicio, selectedCaract, checkInDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Tab switch
  const handleViewChange = (view: MainNavView) => {
    setActiveView(view);
    setSelectedTipo(null);
    setSelectedServicio(null);
    setSelectedCaract(null);
  };

  const handleBookingSuccess = () => {
    setSelectedAlojamientoId(null);
    setSelectedRestauranteId(null);
    setSelectedCircuitoId(null);
    setSelectedEventoId(null);
    updateReservasCount();
    setActiveView('reservas');
  };

  // Instant reactive rating updates for the main grid cards
  const handleRatingUpdated = (
    type: 'alojamiento' | 'restaurante' | 'lugar' | 'evento',
    id: number,
    newRating: number,
    newCount: number
  ) => {
    if (type === 'alojamiento') {
      setAlojamientos((prev) =>
        prev.map((item) =>
          item.id_alojamiento === id
            ? { ...item, rating: newRating, cantidad_resenas: newCount }
            : item
        )
      );
    } else if (type === 'restaurante') {
      setRestaurantes((prev) =>
        prev.map((item) =>
          item.id_resto === id
            ? { ...item, rating: newRating, cantidad_resenas: newCount }
            : item
        )
      );
    } else if (type === 'lugar') {
      setLugares((prev) =>
        prev.map((item) =>
          item.id_lugar_turistico === id
            ? { ...item, rating: newRating, cantidad_resenas: newCount }
            : item
        )
      );
    } else if (type === 'evento') {
      setEventos((prev) =>
        prev.map((item) =>
          item.id_evento === id
            ? { ...item, rating: newRating, cantidad_resenas: newCount }
            : item
        )
      );
    }
  };

  // Smooth scroll and auto-filter when clicking destinations from footer
  const handleFooterSelectDestination = (dest: string) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (activeView === 'reservas' || activeView === 'consultas') {
      setActiveView('alojamientos');
    }
    setDestination(dest);
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip flex flex-col bg-[#f7f7f7]">
      {/* Top Navbar */}
      <Navbar
        activeView={activeView}
        setActiveView={handleViewChange}
        reservasCount={reservasCount}
      />

      {/* Main Content Area */}
      <main className="flex-1 w-full min-w-0">
        {activeView === 'reservas' ? (
          <MyBookingsView onExploreCatalog={() => setActiveView('alojamientos')} />
        ) : activeView === 'consultas' ? (
          <ConsultasPanelView />
        ) : (
          <div>
            {/* Category Filter Bar */}
            <CategoryFilterBar
              mode={activeView}
              tiposAlojamiento={tiposAlojamiento}
              tiposEvento={tiposEvento}
              tiposComida={tiposComida}
              caracteristicasResto={caracteristicasResto}
              servicios={servicios}
              selectedTipo={selectedTipo}
              setSelectedTipo={setSelectedTipo}
              selectedServicio={selectedServicio}
              setSelectedServicio={setSelectedServicio}
              selectedCaract={selectedCaract}
              setSelectedCaract={setSelectedCaract}
            />

            {/* Airbnb Signature Floating Capsule Search */}
            <SearchBar
              mode={activeView}
              destination={destination}
              setDestination={setDestination}
              checkInDate={checkInDate}
              setCheckInDate={setCheckInDate}
              guestCount={guestCount}
              setGuestCount={setGuestCount}
              onSearch={fetchData}
            />

            {/* Catalog Grid View */}
            <div className="max-w-[1440px] mx-auto px-[16px] sm:px-[28px] lg:px-[40px] py-6">
              {/* Error Alert */}
              {fetchError && (
                <div className="mb-8 p-[16px] bg-red-50 border border-red-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-700">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-[#ff385c] shrink-0" />
                    <span>{fetchError}</span>
                  </div>
                  <button
                    onClick={fetchData}
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] px-[16px] py-2 bg-[#ff385c] text-white rounded-xl font-semibold hover:bg-[#e00b41] flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Reintentar
                  </button>
                </div>
              )}

              {/* Loading Skeleton */}
              {isLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="flex flex-col animate-pulse">
                      <div className="aspect-square bg-[#ebebeb] rounded-[12px] mb-3" />
                      <div className="h-4 bg-[#ebebeb] rounded-md w-3/4 mb-2" />
                      <div className="h-3 bg-[#ebebeb] rounded-md w-1/2 mb-2" />
                      <div className="h-4 bg-[#ebebeb] rounded-md w-1/3" />
                    </div>
                  ))}
                </div>
              ) : activeView === 'alojamientos' ? (
                alojamientos.length === 0 ? (
                  <div className="text-center py-20 bg-white rounded-3xl border border-[#ebebeb] max-w-lg mx-auto p-8">
                    <Compass className="w-12 h-12 text-[#c1c1c1] mx-auto mb-3" />
                    <h3 className="text-lg font-bold text-[#222222] mb-1">
                      No encontramos alojamientos
                    </h3>
                    <p className="text-xs text-[#6a6a6a] mb-4">
                      Probá cambiando el destino o los filtros de búsqueda.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-8 sm:gap-y-10">
                    {alojamientos.map((aloj) => (
                      <ListingCard
                        key={aloj.id_alojamiento}
                        item={aloj}
                        type="alojamiento"
                        onClick={() => setSelectedAlojamientoId(aloj.id_alojamiento)}
                      />
                    ))}
                  </div>
                )
              ) : activeView === 'restaurantes' ? (
                restaurantes.length === 0 ? (
                  <div className="text-center py-20 bg-white rounded-3xl border border-[#ebebeb] max-w-lg mx-auto p-8">
                    <Compass className="w-12 h-12 text-[#c1c1c1] mx-auto mb-3" />
                    <h3 className="text-lg font-bold text-[#222222] mb-1">
                      No encontramos restaurantes
                    </h3>
                    <p className="text-xs text-[#6a6a6a] mb-4">
                      Probá cambiando los términos de búsqueda o filtros.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-8 sm:gap-y-10">
                    {restaurantes.map((resto) => (
                      <ListingCard
                        key={resto.id_resto}
                        item={resto}
                        type="restaurante"
                        onClick={() => setSelectedRestauranteId(resto.id_resto)}
                      />
                    ))}
                  </div>
                )
              ) : activeView === 'lugares' ? (
                lugares.length === 0 ? (
                  <div className="text-center py-20 bg-white rounded-3xl border border-[#ebebeb] max-w-lg mx-auto p-8">
                    <Compass className="w-12 h-12 text-[#c1c1c1] mx-auto mb-3" />
                    <h3 className="text-lg font-bold text-[#222222] mb-1">
                      No encontramos lugares turísticos
                    </h3>
                    <p className="text-xs text-[#6a6a6a] mb-4">
                      Probá cambiando la búsqueda.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-8 sm:gap-y-10">
                    {lugares.map((lugar) => (
                      <ListingCard
                        key={lugar.id_lugar_turistico}
                        item={lugar}
                        type="lugar"
                        onClick={() => setSelectedLugarId(lugar.id_lugar_turistico)}
                      />
                    ))}
                  </div>
                )
              ) : activeView === 'circuitos' ? (
                circuitos.length === 0 ? (
                  <div className="text-center py-20 bg-white rounded-3xl border border-[#ebebeb] max-w-lg mx-auto p-8">
                    <Compass className="w-12 h-12 text-[#c1c1c1] mx-auto mb-3" />
                    <h3 className="text-lg font-bold text-[#222222] mb-1">
                      No encontramos circuitos
                    </h3>
                    <p className="text-xs text-[#6a6a6a] mb-4">
                      Probá cambiando los términos de búsqueda.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-8 sm:gap-y-10">
                    {circuitos.map((circ) => (
                      <ListingCard
                        key={circ.id_circuito}
                        item={circ}
                        type="circuito"
                        onClick={() => setSelectedCircuitoId(circ.id_circuito)}
                      />
                    ))}
                  </div>
                )
              ) : eventos.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-3xl border border-[#ebebeb] max-w-lg mx-auto p-8">
                  <Compass className="w-12 h-12 text-[#c1c1c1] mx-auto mb-3" />
                  <h3 className="text-lg font-bold text-[#222222] mb-1">
                    No encontramos eventos
                  </h3>
                  <p className="text-xs text-[#6a6a6a] mb-4">
                    Probá cambiando los términos de búsqueda o las fechas.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-8 sm:gap-y-10">
                  {eventos.map((ev) => (
                    <ListingCard
                      key={ev.id_evento}
                      item={ev}
                      type="evento"
                      onClick={() => setSelectedEventoId(ev.id_evento)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <Footer onSelectDestination={handleFooterSelectDestination} />

      {/* Detail Modals */}
      {selectedAlojamientoId !== null && (
        <AccommodationDetailModal
          idAlojamiento={selectedAlojamientoId}
          onClose={() => setSelectedAlojamientoId(null)}
          onBookingSuccess={handleBookingSuccess}
          onRatingUpdated={(newAvg, newCount) =>
            handleRatingUpdated('alojamiento', selectedAlojamientoId, newAvg, newCount)
          }
        />
      )}

      {selectedRestauranteId !== null && (
        <RestaurantDetailModal
          idResto={selectedRestauranteId}
          onClose={() => setSelectedRestauranteId(null)}
          onBookingSuccess={handleBookingSuccess}
          onRatingUpdated={(newAvg, newCount) =>
            handleRatingUpdated('restaurante', selectedRestauranteId, newAvg, newCount)
          }
        />
      )}

      {selectedLugarId !== null && (
        <TouristPlaceDetailModal
          idLugar={selectedLugarId}
          onClose={() => setSelectedLugarId(null)}
          onSelectCircuito={(id) => {
            setSelectedLugarId(null);
            setSelectedCircuitoId(id);
          }}
          onRatingUpdated={(newAvg, newCount) =>
            handleRatingUpdated('lugar', selectedLugarId, newAvg, newCount)
          }
        />
      )}

      {selectedCircuitoId !== null && (
        <CircuitDetailModal
          idCircuito={selectedCircuitoId}
          onClose={() => setSelectedCircuitoId(null)}
          onBookingSuccess={handleBookingSuccess}
        />
      )}

      {selectedEventoId !== null && (
        <EventDetailModal
          idEvento={selectedEventoId}
          onClose={() => setSelectedEventoId(null)}
          onBookingSuccess={handleBookingSuccess}
          onRatingUpdated={(newAvg, newCount) =>
            handleRatingUpdated('evento', selectedEventoId, newAvg, newCount)
          }
        />
      )}

      {/* Tourist Authentication Modal */}
      <AuthModal />

      {/* Tourist Profile Modal */}
      <ProfileModal />

      {/* Floating Notifications */}
      <ToastContainer />
    </div>
  );
};
export default App;
