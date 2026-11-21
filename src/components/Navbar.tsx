import React, { useState, useRef, useEffect } from 'react';
import { useClient } from '../context/ClientContext';
import {
  Compass,
  Home,
  CalendarCheck,
  Menu,
  ChevronDown,
  Sparkles,
  UtensilsCrossed,
  Route,
  LogOut,
  LogIn,
  User,
  Database,
} from 'lucide-react';

export type MainNavView =
  | 'alojamientos'
  | 'restaurantes'
  | 'lugares'
  | 'circuitos'
  | 'eventos'
  | 'reservas'
  | 'consultas';

interface NavbarProps {
  activeView: MainNavView;
  setActiveView: (view: MainNavView) => void;
  reservasCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  setActiveView,
  reservasCount = 0,
}) => {
  const { currentClient, openAuthModal, logout, openProfileModal } = useClient();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#ebebeb] h-[80px] px-[16px] lg:px-[24px] xl:px-[40px] flex items-center justify-between gap-3 transition-shadow">
      {/* Brand / Logo */}
      <div
        className="flex items-center gap-2 cursor-pointer select-none group shrink-0"
        onClick={() => setActiveView('alojamientos')}
      >
        <div className="w-10 h-10 rounded-full bg-[#ff385c] flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform">
          <Compass className="w-6 h-6" />
        </div>
        <div className="flex flex-col">
          <span className="text-[20px] font-bold tracking-tight text-[#ff385c] leading-none">
            tucumax
          </span>
          <span className="text-[10px] uppercase font-semibold tracking-wider text-[#6a6a6a]">
            Turismo & Reservas
          </span>
        </div>
      </div>

      {/* Center Navigation Tabs (Airbnb style with all 5 main categories + Mis Reservas + Panel de Consultas) */}
      <nav className="hidden lg:flex items-center gap-3.5 xl:gap-5 h-full overflow-x-auto">
        <button
          onClick={() => setActiveView('alojamientos')}
          className={`h-full flex items-center gap-1.5 px-0.5 relative text-[13px] xl:text-[14px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeView === 'alojamientos'
              ? 'text-[#222222]'
              : 'text-[#6a6a6a] hover:text-[#222222]'
          }`}
        >
          <Home className="w-[15px] h-[15px] shrink-0" />
          <span>Alojamientos</span>
          {activeView === 'alojamientos' && (
            <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#222222]" />
          )}
        </button>

        <button
          onClick={() => setActiveView('restaurantes')}
          className={`h-full flex items-center gap-1.5 px-0.5 relative text-[13px] xl:text-[14px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeView === 'restaurantes'
              ? 'text-[#222222]'
              : 'text-[#6a6a6a] hover:text-[#222222]'
          }`}
        >
          <UtensilsCrossed className="w-[15px] h-[15px] shrink-0" />
          <span>Restaurantes</span>
          {activeView === 'restaurantes' && (
            <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#222222]" />
          )}
        </button>

        <button
          onClick={() => setActiveView('lugares')}
          className={`h-full flex items-center gap-1.5 px-0.5 relative text-[13px] xl:text-[14px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeView === 'lugares'
              ? 'text-[#222222]'
              : 'text-[#6a6a6a] hover:text-[#222222]'
          }`}
        >
          <Compass className="w-[15px] h-[15px] shrink-0" />
          <span>Lugares Turísticos</span>
          {activeView === 'lugares' && (
            <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#222222]" />
          )}
        </button>

        <button
          onClick={() => setActiveView('circuitos')}
          className={`h-full flex items-center gap-1.5 px-0.5 relative text-[13px] xl:text-[14px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeView === 'circuitos'
              ? 'text-[#222222]'
              : 'text-[#6a6a6a] hover:text-[#222222]'
          }`}
        >
          <Route className="w-[15px] h-[15px] shrink-0" />
          <span>Circuitos</span>
          {activeView === 'circuitos' && (
            <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#222222]" />
          )}
        </button>

        <button
          onClick={() => setActiveView('eventos')}
          className={`h-full flex items-center gap-1.5 px-0.5 relative text-[13px] xl:text-[14px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeView === 'eventos'
              ? 'text-[#222222]'
              : 'text-[#6a6a6a] hover:text-[#222222]'
          }`}
        >
          <Sparkles className="w-[15px] h-[15px] shrink-0" />
          <span>Eventos y Ferias</span>
          {activeView === 'eventos' && (
            <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#222222]" />
          )}
        </button>

        <button
          onClick={() => setActiveView('reservas')}
          className={`h-full flex items-center gap-1.5 px-0.5 relative text-[13px] xl:text-[14px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeView === 'reservas'
              ? 'text-[#222222]'
              : 'text-[#6a6a6a] hover:text-[#222222]'
          }`}
        >
          <CalendarCheck className="w-[15px] h-[15px] shrink-0" />
          <span>Mis Reservas</span>
          {reservasCount > 0 && (
            <span className="ml-0.5 px-1.5 py-0.5 text-[11px] font-semibold bg-[#ff385c] text-white rounded-full leading-none">
              {reservasCount}
            </span>
          )}
          {activeView === 'reservas' && (
            <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#222222]" />
          )}
        </button>

        <button
          onClick={() => setActiveView('consultas')}
          className={`h-full flex items-center gap-1.5 px-0.5 relative text-[13px] xl:text-[14px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
            activeView === 'consultas'
              ? 'text-[#222222]'
              : 'text-[#6a6a6a] hover:text-[#222222]'
          }`}
        >
          <Database className="w-[15px] h-[15px] shrink-0" />
          <span>Panel de Consultas</span>
          {activeView === 'consultas' && (
            <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#222222]" />
          )}
        </button>
      </nav>

      {/* Right User & Tourist Auth Menu */}
      <div className="flex items-center gap-3 shrink-0" ref={menuRef}>
        {currentClient ? (
          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-2.5 pl-3 pr-1.5 py-1.5 border border-[#ebebeb] hover:shadow-md rounded-full transition-all bg-white cursor-pointer"
              style={{ boxShadow: '0 1px 2px rgba(0,0,0,0.08)' }}
            >
              <Menu className="w-4 h-4 text-[#222222]" />
              <div className="w-7 h-7 rounded-full bg-[#222222] text-white flex items-center justify-center text-xs font-semibold">
                {currentClient.nombre.charAt(0)}
                {currentClient.apellido.charAt(0)}
              </div>
              <span className="text-xs font-semibold text-[#222222] max-w-[100px] truncate hidden sm:inline">
                {currentClient.nombre}
              </span>
              <ChevronDown className="w-3 h-3 text-[#6a6a6a]" />
            </button>

            {menuOpen && (
              <div
                className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-[#ebebeb] py-2 z-50 overflow-hidden animate-slide-down"
                style={{ boxShadow: '0 6px 20px rgba(0,0,0,0.14)' }}
              >
                <div className="px-4 py-3 border-b border-[#ebebeb] bg-[#f7f7f7]">
                  <p className="text-[11px] uppercase tracking-wider text-[#6a6a6a] font-semibold">
                    Sesión iniciada
                  </p>
                  <p className="text-[14px] font-bold text-[#222222]">
                    {currentClient.nombre} {currentClient.apellido}
                  </p>
                  <p className="text-[12px] text-[#6a6a6a] truncate">
                    {currentClient.emails?.[0]?.email || 'Cliente Tucumax'}
                  </p>
                </div>

                <div className="py-1">
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      openProfileModal();
                    }}
                    className="w-full px-4 py-2.5 text-left text-[14px] text-[#222222] hover:bg-[#f7f7f7] flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <User className="w-4 h-4 text-[#ff385c]" />
                    <span className="font-medium">Mi Perfil</span>
                  </button>

                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      setActiveView('reservas');
                    }}
                    className="w-full px-4 py-2.5 text-left text-[14px] text-[#222222] hover:bg-[#f7f7f7] flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <CalendarCheck className="w-4 h-4 text-[#6a6a6a]" />
                    <span>Mis Reservas ({reservasCount})</span>
                  </button>
                </div>

                <div className="border-t border-[#ebebeb] py-1">
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                    }}
                    className="w-full px-4 py-2.5 text-left text-[14px] text-red-600 hover:bg-red-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 text-red-500" />
                    <span>Cerrar sesión</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={() => openAuthModal('login')}
            className="flex items-center gap-2 px-4 py-2 rounded-full border border-[#ebebeb] hover:border-[#222222] hover:shadow-xs transition-all bg-white text-xs font-semibold text-[#222222] cursor-pointer"
          >
            <LogIn className="w-4 h-4 text-[#ff385c]" />
            <span>Ingresar / Registrarse</span>
          </button>
        )}
      </div>
    </header>
  );
};
