import React, { useState, useEffect, useCallback } from 'react';
import {
  Database,
  Search,
  RefreshCw,
  Calendar,
  MapPin,
  Star,
  Award,
  Route,
  BedDouble,
  Clock,
  AlertCircle,
  Inbox,
  UtensilsCrossed,
  Sparkles,
  Receipt,
  CheckCircle2,
} from 'lucide-react';
import * as api from '../services/api';
import {
  LocalidadRead,
  CircuitoRead,
  ConsultaAgendaEventoRead,
  ConsultaRestauranteComentadoRead,
  ConsultaEventoPatrocinadoresRead,
  ConsultaCircuitoLugarRead,
  ConsultaImporteReservaHabitacionRead,
} from '../types';

type ConsultaTabId = 1 | 2 | 3 | 4 | 5;

const MESES = [
  { value: 1, label: 'Enero' },
  { value: 2, label: 'Febrero' },
  { value: 3, label: 'Marzo' },
  { value: 4, label: 'Abril' },
  { value: 5, label: 'Mayo' },
  { value: 6, label: 'Junio' },
  { value: 7, label: 'Julio' },
  { value: 8, label: 'Agosto' },
  { value: 9, label: 'Septiembre' },
  { value: 10, label: 'Octubre' },
  { value: 11, label: 'Noviembre' },
  { value: 12, label: 'Diciembre' },
];

const ANIOS_OPCIONES = [
  { value: '', label: 'Todos los años' },
  { value: '2026', label: '2026' },
  { value: '2027', label: '2027' },
];

const formatARS = (amount: number): string => {
  const num = Number(amount || 0);
  return `$${num.toLocaleString('es-AR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} ARS`;
};

const formatDateTime = (iso: string): string => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  const datePart = d.toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${datePart} · ${timePart} hs`;
};

const formatDateOnly = (dateStr: string): string => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('es-AR');
};

const formatResultCount = (count: number): string =>
  `${count} ${count === 1 ? 'resultado encontrado' : 'resultados encontrados'}`;

interface TabMeta {
  id: ConsultaTabId;
  shortTitle: string;
  fullTitle: string;
  subtitle: string;
  endpoint: string;
}

const TABS: TabMeta[] = [
  {
    id: 1,
    shortTitle: 'Agenda de eventos',
    fullTitle: 'Agenda de eventos por localidad',
    subtitle: 'Eventos filtrados por localidad y rango de fechas',
    endpoint: 'GET /consultas/agenda-eventos',
  },
  {
    id: 2,
    shortTitle: 'Restaurantes (≥ 2)',
    fullTitle: 'Restaurantes (≥ 2 comentarios)',
    subtitle: 'Con 2 o más reseñas y promedio de estrellas',
    endpoint: 'GET /consultas/restaurantes-comentados',
  },
  {
    id: 3,
    shortTitle: 'Eventos y patrocinadores',
    fullTitle: 'Eventos y patrocinadores',
    subtitle: 'Cantidad de sponsors por evento en un mes',
    endpoint: 'GET /consultas/eventos-patrocinadores',
  },
  {
    id: 4,
    shortTitle: 'Lugares por circuito',
    fullTitle: 'Lugares por circuito',
    subtitle: 'Atractivos turísticos incluidos en cada circuito',
    endpoint: 'GET /consultas/circuito-lugares/{id_circuito}',
  },
  {
    id: 5,
    shortTitle: 'Importe de habitaciones',
    fullTitle: 'Importe de reservas de habitación',
    subtitle: 'Detalle e importe total de reservas activas',
    endpoint: 'GET /consultas/importe-reservas-habitacion',
  },
];

export const ConsultasPanelView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ConsultaTabId>(1);

  // Catalogs for dropdowns
  const [localidades, setLocalidades] = useState<LocalidadRead[]>([]);
  const [circuitos, setCircuitos] = useState<CircuitoRead[]>([]);
  const [loadingCatalogs, setLoadingCatalogs] = useState(true);

  // --- Query 1: Agenda de eventos por localidad ---
  const [q1Localidad, setQ1Localidad] = useState('');
  const [q1Desde, setQ1Desde] = useState('2026-01-01');
  const [q1Hasta, setQ1Hasta] = useState('2026-12-31');
  const [q1Data, setQ1Data] = useState<ConsultaAgendaEventoRead[]>([]);
  const [q1Loading, setQ1Loading] = useState(false);
  const [q1Error, setQ1Error] = useState<string | null>(null);
  const [q1Queried, setQ1Queried] = useState(false);

  // --- Query 2: Restaurantes (>= 2 comentarios) ---
  const [q2Data, setQ2Data] = useState<ConsultaRestauranteComentadoRead[]>([]);
  const [q2Loading, setQ2Loading] = useState(false);
  const [q2Error, setQ2Error] = useState<string | null>(null);
  const [q2Queried, setQ2Queried] = useState(false);

  // --- Query 3: Eventos y patrocinadores ---
  const [q3Mes, setQ3Mes] = useState<number>(9);
  const [q3Anio, setQ3Anio] = useState<string>('');
  const [q3Data, setQ3Data] = useState<ConsultaEventoPatrocinadoresRead[]>([]);
  const [q3Loading, setQ3Loading] = useState(false);
  const [q3Error, setQ3Error] = useState<string | null>(null);
  const [q3Queried, setQ3Queried] = useState(false);

  // --- Query 4: Lugares por circuito ---
  const [q4CircuitoId, setQ4CircuitoId] = useState<string>('');
  const [q4Data, setQ4Data] = useState<ConsultaCircuitoLugarRead[]>([]);
  const [q4Loading, setQ4Loading] = useState(false);
  const [q4Error, setQ4Error] = useState<string | null>(null);
  const [q4Queried, setQ4Queried] = useState(false);

  // --- Query 5: Importe de reservas de habitación ---
  const [q5Mes, setQ5Mes] = useState<number>(10);
  const [q5Anio, setQ5Anio] = useState<string>('');
  const [q5Data, setQ5Data] = useState<ConsultaImporteReservaHabitacionRead[]>([]);
  const [q5Loading, setQ5Loading] = useState(false);
  const [q5Error, setQ5Error] = useState<string | null>(null);
  const [q5Queried, setQ5Queried] = useState(false);

  // Load localidades & circuitos on mount
  useEffect(() => {
    let active = true;
    setLoadingCatalogs(true);
    Promise.all([
      api.getLocalidades().catch(() => []),
      api.getCircuitos().catch(() => []),
    ])
      .then(([locs, circs]) => {
        if (!active) return;
        setLocalidades(locs);
        setCircuitos(circs);
        if (locs.length > 0) {
          const smt = locs.find((l) =>
            l.nombre_localidad.toLowerCase().includes('san miguel')
          );
          setQ1Localidad(smt ? smt.nombre_localidad : locs[0].nombre_localidad);
        }
        if (circs.length > 0) {
          setQ4CircuitoId(String(circs[0].id_circuito));
        }
      })
      .finally(() => {
        if (active) setLoadingCatalogs(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Handlers for each query
  const handleRunQ1 = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!q1Localidad) {
      setQ1Error('Seleccioná una localidad antes de consultar.');
      return;
    }
    if (!q1Desde || !q1Hasta) {
      setQ1Error('Completá las fechas "Desde" y "Hasta".');
      return;
    }
    if (q1Desde > q1Hasta) {
      setQ1Error('La fecha "Desde" no puede ser posterior a la fecha "Hasta".');
      return;
    }

    setQ1Loading(true);
    setQ1Error(null);
    try {
      const rows = await api.getConsultaAgendaEventos({
        localidad: q1Localidad,
        fecha_desde: q1Desde,
        fecha_hasta: q1Hasta,
      });
      setQ1Data(rows);
      setQ1Queried(true);
    } catch (err: any) {
      setQ1Error(err.message || 'Error al ejecutar la consulta de agenda de eventos.');
    } finally {
      setQ1Loading(false);
    }
  };

  const handleRunQ2 = useCallback(async () => {
    setQ2Loading(true);
    setQ2Error(null);
    try {
      const rows = await api.getConsultaRestaurantesComentados();
      setQ2Data(rows);
      setQ2Queried(true);
    } catch (err: any) {
      setQ2Error(err.message || 'Error al consultar restaurantes comentados.');
    } finally {
      setQ2Loading(false);
    }
  }, []);

  // Auto-load Query 2 whenever entering sub-tab 2
  useEffect(() => {
    if (activeTab === 2) {
      handleRunQ2();
    }
  }, [activeTab, handleRunQ2]);

  const handleRunQ3 = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setQ3Loading(true);
    setQ3Error(null);
    try {
      const rows = await api.getConsultaEventosPatrocinadores({
        mes: q3Mes,
        anio: q3Anio ? Number(q3Anio) : undefined,
      });
      setQ3Data(rows);
      setQ3Queried(true);
    } catch (err: any) {
      setQ3Error(err.message || 'Error al consultar eventos y patrocinadores.');
    } finally {
      setQ3Loading(false);
    }
  };

  const handleRunQ4 = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!q4CircuitoId) {
      setQ4Error('Seleccioná un circuito para consultar sus lugares turísticos.');
      return;
    }
    setQ4Loading(true);
    setQ4Error(null);
    try {
      const rows = await api.getConsultaCircuitoLugares(Number(q4CircuitoId));
      setQ4Data(rows);
      setQ4Queried(true);
    } catch (err: any) {
      setQ4Error(err.message || 'Error al consultar los lugares del circuito.');
    } finally {
      setQ4Loading(false);
    }
  };

  const handleRunQ5 = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setQ5Loading(true);
    setQ5Error(null);
    try {
      const rows = await api.getConsultaImporteReservasHabitacion({
        mes: q5Mes,
        anio: q5Anio ? Number(q5Anio) : undefined,
      });
      setQ5Data(rows);
      setQ5Queried(true);
    } catch (err: any) {
      setQ5Error(err.message || 'Error al consultar el importe de reservas de habitación.');
    } finally {
      setQ5Loading(false);
    }
  };

  const activeMeta = TABS.find((t) => t.id === activeTab)!;

  // Derived totals for Q5
  const q5TotalImporte = q5Data.reduce((acc, row) => acc + Number(row.importe || 0), 0);

  // Reusable states (explicit px sizing avoids Tailwind v4 --spacing-4/8/16 overrides in index.css)
  const renderLoading = () => (
    <div className="py-[56px] px-6 flex flex-col items-center justify-center gap-3 text-center">
      <div className="w-[36px] h-[36px] border-[3px] border-[#ff385c] border-t-transparent rounded-full animate-spin" />
      <p className="text-sm font-semibold text-[#222222]">Ejecutando consulta...</p>
      <p className="text-xs text-[#6a6a6a]">Obteniendo registros en vivo desde la base de datos</p>
    </div>
  );

  const renderError = (message: string, onRetry: () => void) => (
    <div className="p-6">
      <div className="p-[16px] bg-red-50 border border-red-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-700">
        <div className="flex items-center gap-2.5">
          <AlertCircle className="w-[20px] h-[20px] text-[#ff385c] shrink-0" />
          <span className="font-medium">{message}</span>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="px-[16px] py-2 bg-[#ff385c] hover:bg-[#e00b41] text-white rounded-xl font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
        >
          <RefreshCw className="w-[14px] h-[14px]" />
          Reintentar
        </button>
      </div>
    </div>
  );

  const renderEmpty = (title: string, description: string) => (
    <div className="py-[56px] px-6 text-center flex flex-col items-center justify-center">
      <div className="w-[56px] h-[56px] rounded-full bg-[#f7f7f7] border border-[#ebebeb] flex items-center justify-center mb-3 text-[#6a6a6a]">
        <Inbox className="w-[24px] h-[24px]" />
      </div>
      <h3 className="text-[16px] font-semibold text-[#222222] mb-1">{title}</h3>
      <p className="text-[13px] text-[#6a6a6a] max-w-md leading-relaxed">{description}</p>
    </div>
  );

  const renderPromptBeforeQuery = (hint: string) => (
    <div className="py-[56px] px-6 text-center flex flex-col items-center justify-center">
      <div className="w-[56px] h-[56px] rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center mb-3 text-[#ff385c]">
        <Search className="w-[24px] h-[24px]" />
      </div>
      <h3 className="text-[16px] font-semibold text-[#222222] mb-1">Lista para consultar</h3>
      <p className="text-[13px] text-[#6a6a6a] max-w-md leading-relaxed">{hint}</p>
    </div>
  );

  const renderResultsHeader = (
    endpointLabel: string,
    count: number,
    queried: boolean,
    loading: boolean
  ) => (
    <div className="px-[16px] sm:px-6 py-[16px] border-b border-[#ebebeb] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
      <div className="flex items-center gap-2 flex-wrap min-w-0">
        <span className="text-[14px] font-semibold text-[#222222]">Resultados de la consulta</span>
        <code className="text-[11px] font-medium text-[#6a6a6a] bg-[#f7f7f7] border border-[#ebebeb] px-2.5 py-0.5 rounded-full break-all sm:break-normal max-w-full">
          {endpointLabel}
        </code>
      </div>

      <div className="flex items-center gap-2">
        {loading ? (
          <span className="text-xs font-medium text-[#6a6a6a]">Consultando...</span>
        ) : queried ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#222222] bg-[#f7f7f7] border border-[#ebebeb] px-3 py-1 rounded-full">
            <CheckCircle2 className="w-[14px] h-[14px] text-[#ff385c] shrink-0" />
            {formatResultCount(count)}
          </span>
        ) : (
          <span className="text-xs text-[#6a6a6a]">Sin ejecutar aún</span>
        )}
      </div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto py-10 px-[16px] sm:px-[32px] lg:px-10 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-[16px] pb-6 border-b border-[#ebebeb]">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#ff385c] bg-rose-50 border border-rose-100 px-3 py-1 rounded-full mb-2.5">
            <Database className="w-[14px] h-[14px] shrink-0" />
            <span>Defensa de Bases de Datos · SQL en vivo</span>
          </span>
          <h1 className="text-[28px] font-bold text-[#222222] tracking-tight leading-tight">
            Panel de Consultas
          </h1>
          <p className="text-[14px] text-[#6a6a6a] mt-1">
            Ejecutá en tiempo real las 5 consultas SQL del proyecto integrador sobre la base de datos de Tucumax.
          </p>
        </div>
      </div>

      {/* 1..5 Numbered Sub-tab Selector (horizontal swipe pills on mobile/tablet, 5-col grid on desktop) */}
      <div className="flex overflow-x-auto no-scrollbar gap-2.5 pb-1 snap-x snap-mandatory lg:grid lg:grid-cols-5 lg:gap-3 lg:overflow-visible lg:pb-0">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`group text-left p-3.5 min-w-[215px] sm:min-w-[235px] lg:min-w-0 min-h-[48px] shrink-0 snap-start rounded-2xl border transition-all cursor-pointer flex items-start gap-2.5 ${
                isActive
                  ? 'bg-white border-[#ff385c] ring-2 ring-[#ff385c]/15 shadow-sm'
                  : 'bg-white border-[#ebebeb] hover:border-[#c1c1c1] hover:shadow-xs'
              }`}
            >
              <span
                className={`w-[26px] h-[26px] rounded-full text-xs font-bold flex items-center justify-center shrink-0 transition-colors mt-0.5 ${
                  isActive
                    ? 'bg-[#ff385c] text-white'
                    : 'bg-[#f7f7f7] text-[#222222] border border-[#ebebeb] group-hover:bg-[#ebebeb]'
                }`}
              >
                {tab.id}
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[#222222] leading-snug">
                  {tab.shortTitle}
                </p>
                <p className="text-[11px] text-[#6a6a6a] mt-0.5 leading-snug">
                  {tab.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Query Filter Card */}
      <div className="bg-white rounded-2xl border border-[#ebebeb] p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-[16px] border-b border-[#ebebeb]">
          <div className="flex items-center gap-3">
            <div className="w-[40px] h-[40px] rounded-xl bg-rose-50 text-[#ff385c] flex items-center justify-center shrink-0">
              {activeTab === 1 && <Calendar className="w-[20px] h-[20px]" />}
              {activeTab === 2 && <UtensilsCrossed className="w-[20px] h-[20px]" />}
              {activeTab === 3 && <Award className="w-[20px] h-[20px]" />}
              {activeTab === 4 && <Route className="w-[20px] h-[20px]" />}
              {activeTab === 5 && <BedDouble className="w-[20px] h-[20px]" />}
            </div>
            <div>
              <h2 className="text-[18px] font-bold text-[#222222] leading-snug">
                {activeMeta.id}) {activeMeta.fullTitle}
              </h2>
              <p className="text-xs text-[#6a6a6a] mt-0.5">{activeMeta.subtitle}</p>
            </div>
          </div>
        </div>

        {/* ================================================================ */}
        {/* FILTER BAR PER SUB-TAB                                           */}
        {/* ================================================================ */}

        {/* TAB 1 FILTERS */}
        {activeTab === 1 && (
          <form
            onSubmit={handleRunQ1}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[16px] items-end"
          >
            <div>
              <label
                htmlFor="q1-localidad"
                className="block text-xs font-semibold text-[#222222] mb-1.5"
              >
                Localidad
              </label>
              <select
                id="q1-localidad"
                value={q1Localidad}
                onChange={(e) => setQ1Localidad(e.target.value)}
                disabled={loadingCatalogs || localidades.length === 0}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-[#dddddd] rounded-xl text-[#222222] focus:outline-none focus:border-[#222222] transition-colors disabled:bg-[#f7f7f7]"
              >
                {loadingCatalogs ? (
                  <option value="">Cargando localidades...</option>
                ) : localidades.length === 0 ? (
                  <option value="">Sin localidades disponibles</option>
                ) : (
                  localidades.map((loc) => (
                    <option key={loc.id_localidad} value={loc.nombre_localidad}>
                      {loc.nombre_localidad}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="q1-desde"
                className="block text-xs font-semibold text-[#222222] mb-1.5"
              >
                Fecha desde
              </label>
              <input
                id="q1-desde"
                type="date"
                value={q1Desde}
                onChange={(e) => setQ1Desde(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-[#dddddd] rounded-xl text-[#222222] focus:outline-none focus:border-[#222222] transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="q1-hasta"
                className="block text-xs font-semibold text-[#222222] mb-1.5"
              >
                Fecha hasta
              </label>
              <input
                id="q1-hasta"
                type="date"
                value={q1Hasta}
                onChange={(e) => setQ1Hasta(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-[#dddddd] rounded-xl text-[#222222] focus:outline-none focus:border-[#222222] transition-colors"
              />
            </div>

            <div>
              <button
                type="submit"
                disabled={q1Loading || loadingCatalogs || !q1Localidad}
                className="w-full min-h-[44px] px-5 py-2.5 bg-[#ff385c] hover:bg-[#e00b41] text-white text-sm font-semibold rounded-xl transition-all shadow-xs hover:shadow-sm disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Search className="w-[16px] h-[16px] shrink-0" />
                <span>{q1Loading ? 'Consultando...' : 'Consultar'}</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 2 CONTROLS (AUTO-LOAD + REFRESH) */}
        {activeTab === 2 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#f7f7f7] rounded-xl p-[16px] border border-[#ebebeb]">
            <p className="text-xs text-[#6a6a6a] leading-relaxed">
              Esta consulta se ejecuta automáticamente al ingresar y agrupa los restaurantes con{' '}
              <strong className="text-[#222222]">2 o más comentarios</strong> ordenados por mejor
              calificación promedio.
            </p>
            <button
              type="button"
              onClick={handleRunQ2}
              disabled={q2Loading}
              className="w-full sm:w-auto min-h-[44px] px-[16px] py-2 bg-[#ff385c] hover:bg-[#e00b41] text-white text-xs font-semibold rounded-xl transition-all shadow-xs disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-2 shrink-0"
            >
              <RefreshCw className={`w-[14px] h-[14px] shrink-0 ${q2Loading ? 'animate-spin' : ''}`} />
              <span>{q2Loading ? 'Actualizando...' : 'Actualizar'}</span>
            </button>
          </div>
        )}

        {/* TAB 3 FILTERS */}
        {activeTab === 3 && (
          <form onSubmit={handleRunQ3} className="grid grid-cols-1 sm:grid-cols-3 gap-[16px] items-end">
            <div>
              <label
                htmlFor="q3-mes"
                className="block text-xs font-semibold text-[#222222] mb-1.5"
              >
                Mes
              </label>
              <select
                id="q3-mes"
                value={q3Mes}
                onChange={(e) => setQ3Mes(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-[#dddddd] rounded-xl text-[#222222] focus:outline-none focus:border-[#222222] transition-colors"
              >
                {MESES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.value} — {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="q3-anio"
                className="block text-xs font-semibold text-[#222222] mb-1.5"
              >
                Año <span className="font-normal text-[#6a6a6a]">(opcional)</span>
              </label>
              <select
                id="q3-anio"
                value={q3Anio}
                onChange={(e) => setQ3Anio(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-[#dddddd] rounded-xl text-[#222222] focus:outline-none focus:border-[#222222] transition-colors"
              >
                {ANIOS_OPCIONES.map((a) => (
                  <option key={a.value || 'all'} value={a.value}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <button
                type="submit"
                disabled={q3Loading}
                className="w-full min-h-[44px] px-5 py-2.5 bg-[#ff385c] hover:bg-[#e00b41] text-white text-sm font-semibold rounded-xl transition-all shadow-xs hover:shadow-sm disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Search className="w-[16px] h-[16px] shrink-0" />
                <span>{q3Loading ? 'Consultando...' : 'Consultar'}</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 4 FILTERS */}
        {activeTab === 4 && (
          <form onSubmit={handleRunQ4} className="grid grid-cols-1 sm:grid-cols-3 gap-[16px] items-end">
            <div className="sm:col-span-2">
              <label
                htmlFor="q4-circuito"
                className="block text-xs font-semibold text-[#222222] mb-1.5"
              >
                Circuito turístico
              </label>
              <select
                id="q4-circuito"
                value={q4CircuitoId}
                onChange={(e) => setQ4CircuitoId(e.target.value)}
                disabled={loadingCatalogs || circuitos.length === 0}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-[#dddddd] rounded-xl text-[#222222] focus:outline-none focus:border-[#222222] transition-colors disabled:bg-[#f7f7f7]"
              >
                {loadingCatalogs ? (
                  <option value="">Cargando circuitos...</option>
                ) : circuitos.length === 0 ? (
                  <option value="">Sin circuitos disponibles</option>
                ) : (
                  circuitos.map((c) => (
                    <option key={c.id_circuito} value={c.id_circuito}>
                      #{c.id_circuito} — {c.nombre}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <button
                type="submit"
                disabled={q4Loading || loadingCatalogs || !q4CircuitoId}
                className="w-full min-h-[44px] px-5 py-2.5 bg-[#ff385c] hover:bg-[#e00b41] text-white text-sm font-semibold rounded-xl transition-all shadow-xs hover:shadow-sm disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Search className="w-[16px] h-[16px] shrink-0" />
                <span>{q4Loading ? 'Consultando...' : 'Consultar'}</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 5 FILTERS */}
        {activeTab === 5 && (
          <form onSubmit={handleRunQ5} className="grid grid-cols-1 sm:grid-cols-3 gap-[16px] items-end">
            <div>
              <label
                htmlFor="q5-mes"
                className="block text-xs font-semibold text-[#222222] mb-1.5"
              >
                Mes
              </label>
              <select
                id="q5-mes"
                value={q5Mes}
                onChange={(e) => setQ5Mes(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-[#dddddd] rounded-xl text-[#222222] focus:outline-none focus:border-[#222222] transition-colors"
              >
                {MESES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.value} — {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="q5-anio"
                className="block text-xs font-semibold text-[#222222] mb-1.5"
              >
                Año <span className="font-normal text-[#6a6a6a]">(opcional)</span>
              </label>
              <select
                id="q5-anio"
                value={q5Anio}
                onChange={(e) => setQ5Anio(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-[#dddddd] rounded-xl text-[#222222] focus:outline-none focus:border-[#222222] transition-colors"
              >
                {ANIOS_OPCIONES.map((a) => (
                  <option key={a.value || 'all'} value={a.value}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <button
                type="submit"
                disabled={q5Loading}
                className="w-full min-h-[44px] px-5 py-2.5 bg-[#ff385c] hover:bg-[#e00b41] text-white text-sm font-semibold rounded-xl transition-all shadow-xs hover:shadow-sm disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Search className="w-[16px] h-[16px] shrink-0" />
                <span>{q5Loading ? 'Consultando...' : 'Consultar'}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* ================================================================ */}
      {/* TAB 5 QUICK SUMMARY KPI CARDS                                    */}
      {/* ================================================================ */}
      {activeTab === 5 && q5Queried && !q5Loading && !q5Error && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-[16px]">
          <div className="bg-white rounded-2xl border border-[#ebebeb] p-5 flex items-center justify-between shadow-2xs">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6a6a6a]">
                Reservas encontradas
              </p>
              <p className="text-[26px] font-bold text-[#222222] mt-1.5 leading-none">
                {q5Data.length}
              </p>
              <p className="text-xs text-[#6a6a6a] mt-1.5">
                Reservas activas de habitación en {MESES.find((m) => m.value === q5Mes)?.label}
                {q5Anio ? ` ${q5Anio}` : ' (todos los años)'}
              </p>
            </div>
            <div className="w-[44px] h-[44px] rounded-2xl bg-[#f7f7f7] border border-[#ebebeb] flex items-center justify-center text-[#222222] shrink-0">
              <BedDouble className="w-[20px] h-[20px]" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#ebebeb] p-5 flex items-center justify-between shadow-2xs">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6a6a6a]">
                Suma total de importes
              </p>
              <p className="text-[26px] font-bold text-[#222222] mt-1.5 leading-none">
                {formatARS(q5TotalImporte)}
              </p>
              <p className="text-xs text-[#6a6a6a] mt-1.5">
                Total acumulado según precio congelado × noches
              </p>
            </div>
            <div className="w-[44px] h-[44px] rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-[#ff385c] shrink-0">
              <Receipt className="w-[20px] h-[20px]" />
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* RESULTS TABLE CONTAINER                                          */}
      {/* ================================================================ */}
      <div className="bg-white rounded-2xl border border-[#ebebeb] overflow-hidden shadow-2xs">
        {/* TAB 1 RESULTS */}
        {activeTab === 1 && (
          <>
            {renderResultsHeader(activeMeta.endpoint, q1Data.length, q1Queried, q1Loading)}
            {q1Loading ? (
              renderLoading()
            ) : q1Error ? (
              renderError(q1Error, () => handleRunQ1())
            ) : !q1Queried ? (
              renderPromptBeforeQuery(
                'Seleccioná una localidad y un rango de fechas, y hacé clic en "Consultar" para ver la agenda de eventos.'
              )
            ) : q1Data.length === 0 ? (
              renderEmpty(
                'No se encontraron eventos para este filtro',
                `No hay eventos registrados en ${q1Localidad} entre el ${formatDateOnly(q1Desde)} y el ${formatDateOnly(q1Hasta)}. Probá ampliando el rango de fechas o eligiendo otra localidad.`
              )
            ) : (
              <div className="overflow-x-auto w-full">
                <table className="w-full min-w-[640px] text-left border-collapse">
                  <thead>
                    <tr className="bg-[#f7f7f7] border-b border-[#ebebeb] text-[11px] font-semibold uppercase tracking-wider text-[#6a6a6a]">
                      <th className="px-5 py-3.5">Evento</th>
                      <th className="px-5 py-3.5">Localidad</th>
                      <th className="px-5 py-3.5">Tipo de evento</th>
                      <th className="px-5 py-3.5">Fecha y hora de inicio</th>
                      <th className="px-5 py-3.5 text-right">Precio</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ebebeb] text-[14px]">
                    {q1Data.map((row, idx) => (
                      <tr
                        key={`${row.nombre_evento}-${row.fecha_inicio}-${idx}`}
                        className="hover:bg-[#fafafa] transition-colors"
                      >
                        <td className="px-5 py-[14px] font-semibold text-[#222222]">
                          <div className="flex items-center gap-2">
                            <Sparkles className="w-[16px] h-[16px] text-[#ff385c] shrink-0" />
                            <span>{row.nombre_evento}</span>
                          </div>
                        </td>
                        <td className="px-5 py-[14px] text-[#222222]">
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-[15px] h-[15px] text-[#6a6a6a] shrink-0" />
                            <span>{row.nombre_localidad}</span>
                          </div>
                        </td>
                        <td className="px-5 py-[14px]">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[#f7f7f7] text-[#222222] border border-[#ebebeb]">
                            {row.tipo_evento}
                          </span>
                        </td>
                        <td className="px-5 py-[14px] text-[#6a6a6a] whitespace-nowrap">
                          {formatDateTime(row.fecha_inicio)}
                        </td>
                        <td className="px-5 py-[14px] text-right font-semibold text-[#222222] whitespace-nowrap">
                          {formatARS(row.precio)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* TAB 2 RESULTS */}
        {activeTab === 2 && (
          <>
            {renderResultsHeader(activeMeta.endpoint, q2Data.length, q2Queried, q2Loading)}
            {q2Loading ? (
              renderLoading()
            ) : q2Error ? (
              renderError(q2Error, handleRunQ2)
            ) : q2Data.length === 0 ? (
              renderEmpty(
                'Sin restaurantes con 2 o más comentarios',
                'Todavía no hay restaurantes en la base de datos que superen el mínimo de 2 reseñas registradas.'
              )
            ) : (
              <div className="overflow-x-auto w-full">
                <table className="w-full min-w-[480px] text-left border-collapse">
                  <thead>
                    <tr className="bg-[#f7f7f7] border-b border-[#ebebeb] text-[11px] font-semibold uppercase tracking-wider text-[#6a6a6a]">
                      <th className="px-5 py-3.5">Restaurante</th>
                      <th className="px-5 py-3.5 text-center">Cantidad de comentarios</th>
                      <th className="px-5 py-3.5 text-right">Promedio de estrellas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ebebeb] text-[14px]">
                    {q2Data.map((row, idx) => (
                      <tr
                        key={`${row.nombre_resto}-${idx}`}
                        className="hover:bg-[#fafafa] transition-colors"
                      >
                        <td className="px-5 py-[14px] font-semibold text-[#222222]">
                          <div className="flex items-center gap-2.5">
                            <UtensilsCrossed className="w-[16px] h-[16px] text-[#ff385c] shrink-0" />
                            <span>{row.nombre_resto}</span>
                          </div>
                        </td>
                        <td className="px-5 py-[14px] text-center">
                          <span className="inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-semibold bg-[#f7f7f7] text-[#222222] border border-[#ebebeb]">
                            {row.cantidad_comentarios}{' '}
                            {row.cantidad_comentarios === 1 ? 'comentario' : 'comentarios'}
                          </span>
                        </td>
                        <td className="px-5 py-[14px] text-right">
                          <div className="inline-flex items-center justify-end gap-1.5 font-bold text-[#222222]">
                            <Star className="w-[18px] h-[18px] fill-[#FFB400] text-[#FFB400] shrink-0" />
                            <span>{Number(row.promedio_estrellas).toFixed(2)}</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* TAB 3 RESULTS */}
        {activeTab === 3 && (
          <>
            {renderResultsHeader(activeMeta.endpoint, q3Data.length, q3Queried, q3Loading)}
            {q3Loading ? (
              renderLoading()
            ) : q3Error ? (
              renderError(q3Error, () => handleRunQ3())
            ) : !q3Queried ? (
              renderPromptBeforeQuery(
                'Elegí un mes (y opcionalmente un año) y presioná "Consultar" para listar los eventos y su cantidad de patrocinadores.'
              )
            ) : q3Data.length === 0 ? (
              renderEmpty(
                'No se encontraron eventos en el período elegido',
                `No hay eventos programados para ${MESES.find((m) => m.value === q3Mes)?.label}${q3Anio ? ` de ${q3Anio}` : ''}. Probá con otro mes o seleccionando "Todos los años".`
              )
            ) : (
              <div className="overflow-x-auto w-full">
                <table className="w-full min-w-[500px] text-left border-collapse">
                  <thead>
                    <tr className="bg-[#f7f7f7] border-b border-[#ebebeb] text-[11px] font-semibold uppercase tracking-wider text-[#6a6a6a]">
                      <th className="px-5 py-3.5">Evento</th>
                      <th className="px-5 py-3.5">Fecha y hora de inicio</th>
                      <th className="px-5 py-3.5 text-right">Patrocinadores</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ebebeb] text-[14px]">
                    {q3Data.map((row, idx) => {
                      const isZero = row.cantidad_patrocinadores === 0;
                      return (
                        <tr
                          key={`${row.nombre_evento}-${row.fecha_inicio}-${idx}`}
                          className="hover:bg-[#fafafa] transition-colors"
                        >
                          <td className="px-5 py-[14px] font-semibold text-[#222222]">
                            <div className="flex items-center gap-2">
                              <Sparkles className="w-[16px] h-[16px] text-[#ff385c] shrink-0" />
                              <span>{row.nombre_evento}</span>
                            </div>
                          </td>
                          <td className="px-5 py-[14px] text-[#6a6a6a] whitespace-nowrap">
                            {formatDateTime(row.fecha_inicio)}
                          </td>
                          <td className="px-5 py-[14px] text-right">
                            {isZero ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#f0f0f0] text-[#6a6a6a] border border-[#e0e0e0]">
                                <span>0 · Sin patrocinadores</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-[#ff385c] border border-rose-100">
                                <Award className="w-[14px] h-[14px] shrink-0" />
                                <span>
                                  {row.cantidad_patrocinadores}{' '}
                                  {row.cantidad_patrocinadores === 1
                                    ? 'patrocinador'
                                    : 'patrocinadores'}
                                </span>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* TAB 4 RESULTS */}
        {activeTab === 4 && (
          <>
            {renderResultsHeader(
              q4CircuitoId
                ? `GET /consultas/circuito-lugares/${q4CircuitoId}`
                : activeMeta.endpoint,
              q4Data.length,
              q4Queried,
              q4Loading
            )}
            {q4Loading ? (
              renderLoading()
            ) : q4Error ? (
              renderError(q4Error, () => handleRunQ4())
            ) : !q4Queried ? (
              renderPromptBeforeQuery(
                'Seleccioná un circuito del listado superior y presioná "Consultar" para conocer todos los lugares turísticos que incluye.'
              )
            ) : q4Data.length === 0 ? (
              renderEmpty(
                'Este circuito no tiene lugares asociados',
                'No se encontraron lugares turísticos cargados para el circuito seleccionado.'
              )
            ) : (
              <div className="overflow-x-auto w-full">
                <table className="w-full min-w-[640px] text-left border-collapse">
                  <thead>
                    <tr className="bg-[#f7f7f7] border-b border-[#ebebeb] text-[11px] font-semibold uppercase tracking-wider text-[#6a6a6a]">
                      <th className="px-5 py-3.5">Circuito</th>
                      <th className="px-5 py-3.5">Lugar turístico</th>
                      <th className="px-5 py-3.5">Dirección</th>
                      <th className="px-5 py-3.5">Horario</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ebebeb] text-[14px]">
                    {q4Data.map((row, idx) => (
                      <tr
                        key={`${row.nombre_lugar}-${idx}`}
                        className="hover:bg-[#fafafa] transition-colors"
                      >
                        <td className="px-5 py-[14px]">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 text-[#ff385c] border border-rose-100">
                            <Route className="w-[14px] h-[14px] shrink-0" />
                            <span>{row.nombre_circuito}</span>
                          </span>
                        </td>
                        <td className="px-5 py-[14px] font-semibold text-[#222222]">
                          {row.nombre_lugar}
                        </td>
                        <td className="px-5 py-[14px] text-[#6a6a6a]">
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-[15px] h-[15px] text-[#6a6a6a] shrink-0" />
                            <span>{row.direccion}</span>
                          </div>
                        </td>
                        <td className="px-5 py-[14px] text-[#6a6a6a]">
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-[15px] h-[15px] text-[#6a6a6a] shrink-0" />
                            <span>{row.horario}</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* TAB 5 RESULTS */}
        {activeTab === 5 && (
          <>
            {renderResultsHeader(activeMeta.endpoint, q5Data.length, q5Queried, q5Loading)}
            {q5Loading ? (
              renderLoading()
            ) : q5Error ? (
              renderError(q5Error, () => handleRunQ5())
            ) : !q5Queried ? (
              renderPromptBeforeQuery(
                'Seleccioná el mes (y opcionalmente el año) y presioná "Consultar" para calcular el importe de las reservas activas de habitación.'
              )
            ) : q5Data.length === 0 ? (
              renderEmpty(
                'No se encontraron reservas activas para este período',
                `No hay reservas activas de habitación registradas con fecha de inicio en ${MESES.find((m) => m.value === q5Mes)?.label}${q5Anio ? ` de ${q5Anio}` : ''}.`
              )
            ) : (
              <div className="overflow-x-auto w-full">
                <table className="w-full min-w-[780px] text-left border-collapse">
                  <thead>
                    <tr className="bg-[#f7f7f7] border-b border-[#ebebeb] text-[11px] font-semibold uppercase tracking-wider text-[#6a6a6a]">
                      <th className="px-5 py-3.5">ID Reserva</th>
                      <th className="px-5 py-3.5">Cliente</th>
                      <th className="px-5 py-3.5">Habitación</th>
                      <th className="px-5 py-3.5">Fecha inicio</th>
                      <th className="px-5 py-3.5 text-center">Noches</th>
                      <th className="px-5 py-3.5 text-right">Precio congelado</th>
                      <th className="px-5 py-3.5 text-right">Importe total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ebebeb] text-[14px]">
                    {q5Data.map((row, idx) => (
                      <tr
                        key={`${row.id_reserva}-${row.nombre_habitacion}-${row.fecha_inicio}-${idx}`}
                        className="hover:bg-[#fafafa] transition-colors"
                      >
                        <td className="px-5 py-[14px] whitespace-nowrap">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-mono font-semibold bg-[#f7f7f7] text-[#222222] border border-[#ebebeb]">
                            #{row.id_reserva}
                          </span>
                        </td>
                        <td className="px-5 py-[14px] font-medium text-[#222222] whitespace-nowrap">
                          {row.nombre} {row.apellido}
                        </td>
                        <td className="px-5 py-[14px] text-[#222222]">{row.nombre_habitacion}</td>
                        <td className="px-5 py-[14px] text-[#6a6a6a] whitespace-nowrap">
                          {formatDateOnly(row.fecha_inicio)}
                        </td>
                        <td className="px-5 py-[14px] text-center font-medium text-[#222222]">
                          {row.cantidad_noches}
                        </td>
                        <td className="px-5 py-[14px] text-right text-[#6a6a6a] whitespace-nowrap">
                          {formatARS(row.precio_congelado)}
                        </td>
                        <td className="px-5 py-[14px] text-right font-bold text-[#222222] whitespace-nowrap">
                          {formatARS(row.importe)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#f7f7f7] border-t border-[#dddddd]">
                      <td
                        colSpan={5}
                        className="px-5 py-[14px] text-xs font-semibold uppercase tracking-wider text-[#6a6a6a]"
                      >
                        Resumen total · {q5Data.length}{' '}
                        {q5Data.length === 1 ? 'reserva encontrada' : 'reservas encontradas'}
                      </td>
                      <td className="px-5 py-[14px] text-right text-xs font-semibold text-[#6a6a6a]">
                        Suma total:
                      </td>
                      <td className="px-5 py-[14px] text-right text-[15px] font-bold text-[#ff385c] whitespace-nowrap">
                        {formatARS(q5TotalImporte)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
