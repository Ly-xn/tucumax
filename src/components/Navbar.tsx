import React, { useState, useRef, useEffect } from 'react';
import { useClient } from '../context/ClientContext';
import {
  Compass,
  Home,
  CalendarCheck,
  Menu,
  X,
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

interface NavItemConfig {
  id: MainNavView;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItemConfig[] = [
  { id: 'alojamientos', label: 'Alojamientos', Icon: Home },
  { id: 'restaurantes', label: 'Restaurantes', Icon: UtensilsCrossed },
  { id: 'lugares', label: 'Lugares Turísticos', Icon: Compass },
  { id: 'circuitos', label: 'Circuitos', Icon: Route },
  { id: 'eventos', label: 'Eventos y Ferias', Icon: Sparkles },
  { id: 'reservas', label: 'Mis Reservas', Icon: CalendarCheck },
  { id: 'consultas', label: 'Panel de Consultas', Icon: Database },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  setActiveView,
  reservasCount = 0,
}) => {
  const { currentClient, openAuthModal, logout, openProfileModal } = useClient();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMobileMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSelectView = (view: MainNavView) => {
    setActiveView(view);
    setMobileMenuOpen(false);
    setMenuOpen(false);
  };

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 bg-white border-b border-[#ebebeb] min-h-[72px] xl:h-[80px] px-[14px] sm:px-[24px] lg:px-[20px] xl:px-[32px] 2xl:px-[40px] flex items-center justify-between gap-2 sm:gap-3 transition-shadow relative"
    >
      {/* Brand / Logo */}
      <div
        className="flex items-center gap-2 cursor-pointer select-none group shrink-0"
        onClick={() => handleSelectView('alojamientos')}
      >
        <div className="w-[38px] h-[38px] sm:w-[40px] sm:h-[40px] rounded-full bg-[#ff385c] flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform shrink-0">
          <Compass className="w-[22px] h-[22px] sm:w-6 sm:h-6" />
        </div>
        <div className="flex flex-col">
          <span className="text-[18px] sm:text-[20px] font-bold tracking-tight text-[#ff385c] leading-none">
            tucumax
          </span>
          <span className="text-[9px] sm:text-[10px] uppercase font-semibold tracking-wider text-[#6a6a6a] whitespace-nowrap">
            Turismo & Reservas
          </span>
        </div>
      </div>

      {/* Desktop & Medium-screen Navigation Tabs (>= 1024px) */}
      {/* Wraps cleanly at 1024px–1279px so no tab is ever cut off, single crisp row at 1280px+ */}
      <nav
        aria-label="Navegación principal"
        className="hidden lg:flex items-center justify-center flex-wrap xl:flex-nowrap gap-x-3 gap-y-1 xl:gap-x-4 2xl:gap-x-6 py-2 xl:py-0 xl:h-full min-w-0"
      >
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelectView(id)}
              className={`py-1.5 xl:py-0 xl:h-full flex items-center gap-1.5 px-1 relative text-[12.5px] xl:text-[13.5px] 2xl:text-[14px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive ? 'text-[#222222] font-semibold xl:font-medium' : 'text-[#6a6a6a] hover:text-[#222222]'
              }`}
            >
              <Icon className="w-[15px] h-[15px] shrink-0" />
              <span>{label}</span>
              {id === 'reservas' && reservasCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 text-[11px] font-semibold bg-[#ff385c] text-white rounded-full leading-none">
                  {reservasCount}
                </span>
              )}
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#222222]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Right User & Tourist Auth Menu + Mobile Hamburger Trigger */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="relative" ref={menuRef}>
          {currentClient ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setMenuOpen(!menuOpen);
                }}
                className="flex items-center gap-2 pl-2.5 pr-1.5 py-1.5 min-h-[44px] border border-[#ebebeb] hover:shadow-md rounded-full transition-all bg-white cursor-pointer"
                style={{ boxShadow: '0 1px 2px rgba(0,0,0,0.08)' }}
                aria-label="Menú de cuenta"
              >
                <Menu className="w-[16px] h-[16px] text-[#222222] hidden sm:block" />
                <div className="w-[30px] h-[30px] rounded-full bg-[#222222] text-white flex items-center justify-center text-xs font-semibold shrink-0">
                  {currentClient.nombre.charAt(0)}
                  {currentClient.apellido.charAt(0)}
                </div>
                <span className="text-xs font-semibold text-[#222222] max-w-[90px] truncate hidden sm:inline">
                  {currentClient.nombre}
                </span>
                <ChevronDown className="w-[14px] h-[14px] text-[#6a6a6a]" />
              </button>

              {menuOpen && (
                <div
                  className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-28px)] bg-white rounded-2xl shadow-xl border border-[#ebebeb] py-2 z-50 overflow-hidden animate-slide-down"
                  style={{ boxShadow: '0 6px 20px rgba(0,0,0,0.14)' }}
                >
                  <div className="px-[16px] py-3 border-b border-[#ebebeb] bg-[#f7f7f7]">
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
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        openProfileModal();
                      }}
                      className="w-full px-[16px] py-2.5 min-h-[44px] text-left text-[14px] text-[#222222] hover:bg-[#f7f7f7] flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <User className="w-[16px] h-[16px] text-[#ff385c] shrink-0" />
                      <span className="font-medium">Mi Perfil</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectView('reservas')}
                      className="w-full px-[16px] py-2.5 min-h-[44px] text-left text-[14px] text-[#222222] hover:bg-[#f7f7f7] flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <CalendarCheck className="w-[16px] h-[16px] text-[#6a6a6a] shrink-0" />
                      <span>Mis Reservas ({reservasCount})</span>
                    </button>
                  </div>

                  <div className="border-t border-[#ebebeb] py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        logout();
                      }}
                      className="w-full px-[16px] py-2.5 min-h-[44px] text-left text-[14px] text-red-600 hover:bg-red-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-[16px] h-[16px] text-red-500 shrink-0" />
                      <span>Cerrar sesión</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openAuthModal('login');
              }}
              className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-[16px] py-2 min-h-[44px] rounded-full border border-[#ebebeb] hover:border-[#222222] hover:shadow-xs transition-all bg-white text-xs font-semibold text-[#222222] cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-[16px] h-[16px] text-[#ff385c] shrink-0" />
              <span className="sm:hidden">Ingresar</span>
              <span className="hidden sm:inline">Ingresar / Registrarse</span>
            </button>
          )}
        </div>

        {/* Mobile / Tablet Hamburger Button (< 1024px) */}
        <button
          type="button"
          onClick={() => {
            setMenuOpen(false);
            setMobileMenuOpen((prev) => !prev);
          }}
          aria-label={mobileMenuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
          aria-expanded={mobileMenuOpen}
          className="lg:hidden w-[44px] h-[44px] rounded-full border border-[#ebebeb] hover:border-[#222222] hover:bg-[#f7f7f7] flex items-center justify-center text-[#222222] transition-colors cursor-pointer shrink-0"
        >
          {mobileMenuOpen ? (
            <X className="w-[20px] h-[20px]" />
          ) : (
            <Menu className="w-[20px] h-[20px]" />
          )}
        </button>
      </div>

      {/* Mobile / Tablet Dropdown Drawer (< 1024px) */}
      {mobileMenuOpen && (
        <>
          {/* Subtle backdrop */}
          <div
            className="fixed inset-0 top-[72px] bg-black/25 z-30 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          <nav
            aria-label="Navegación móvil"
            className="lg:hidden absolute top-full left-0 right-0 bg-white border-b border-[#ebebeb] shadow-xl z-40 px-[16px] py-3 max-h-[calc(100vh-72px)] overflow-y-auto"
          >
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map(({ id, label, Icon }) => {
                const isActive = activeView === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectView(id)}
                    className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl flex items-center justify-between text-[14px] transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-rose-50 text-[#ff385c] font-semibold'
                        : 'text-[#222222] hover:bg-[#f7f7f7] font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`w-[18px] h-[18px] shrink-0 ${
                          isActive ? 'text-[#ff385c]' : 'text-[#6a6a6a]'
                        }`}
                      />
                      <span>{label}</span>
                    </span>

                    <span className="flex items-center gap-2">
                      {id === 'reservas' && reservasCount > 0 && (
                        <span className="px-2 py-0.5 text-[11px] font-semibold bg-[#ff385c] text-white rounded-full leading-none">
                          {reservasCount}
                        </span>
                      )}
                      {isActive && (
                        <span className="w-2 h-2 rounded-full bg-[#ff385c]" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </>
      )}
    </header>
  );
};
