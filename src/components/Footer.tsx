import React, { useState } from 'react';
import { Globe } from 'lucide-react';
import { InfoModal } from './InfoModal';

interface FooterProps {
  onSelectDestination?: (destination: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onSelectDestination }) => {
  const [activeInfoTopic, setActiveInfoTopic] = useState<string | null>(null);

  const handleDestinationClick = (e: React.MouseEvent, destName: string) => {
    e.preventDefault();
    if (onSelectDestination) {
      onSelectDestination(destName);
    }
  };

  const handleInfoClick = (e: React.MouseEvent, topicKey: string) => {
    e.preventDefault();
    setActiveInfoTopic(topicKey);
  };

  return (
    <footer className="bg-[#f7f7f7] border-t border-[#ebebeb] mt-16 sm:mt-20 pt-10 sm:pt-12 pb-8 px-[20px] sm:px-[40px] text-[#222222]">
      <div className="max-w-7xl mx-auto">
        {/* 3-Column Grid as in DESIGN.md */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-12 border-b border-[#ebebeb]">
          {/* Col 1: Asistencia y Turismo */}
          <div>
            <h4 className="text-[14px] font-semibold text-[#222222] mb-3">
              Asistencia y Turismo
            </h4>
            <ul className="space-y-2.5 text-[14px] text-[#6a6a6a]">
              <li>
                <button
                  type="button"
                  onClick={(e) => handleInfoClick(e, 'ayuda')}
                  className="hover:text-[#222222] transition-colors cursor-pointer text-left"
                >
                  Centro de Ayuda al Turista
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={(e) => handleInfoClick(e, 'seguridad')}
                  className="hover:text-[#222222] transition-colors cursor-pointer text-left"
                >
                  AirCover para Tucumax
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={(e) => handleInfoClick(e, 'accesibilidad')}
                  className="hover:text-[#222222] transition-colors cursor-pointer text-left"
                >
                  Apoyo a personas con discapacidad
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={(e) => handleInfoClick(e, 'cancelacion')}
                  className="hover:text-[#222222] transition-colors cursor-pointer text-left"
                >
                  Políticas de cancelación flexibles
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={(e) => handleInfoClick(e, 'vecindario')}
                  className="hover:text-[#222222] transition-colors cursor-pointer text-left"
                >
                  Reclamos de vecinos y residentes
                </button>
              </li>
            </ul>
          </div>

          {/* Col 2: Destinos en Tucumán (Active Search Filter) */}
          <div>
            <h4 className="text-[14px] font-semibold text-[#222222] mb-3">
              Destinos en Tucumán
            </h4>
            <ul className="space-y-2.5 text-[14px] text-[#6a6a6a]">
              <li>
                <button
                  type="button"
                  onClick={(e) => handleDestinationClick(e, 'San Miguel de Tucumán')}
                  className="hover:text-[#222222] transition-colors cursor-pointer text-left group flex items-center gap-1.5"
                >
                  <span>San Miguel de Tucumán</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={(e) => handleDestinationClick(e, 'Tafí del Valle')}
                  className="hover:text-[#222222] transition-colors cursor-pointer text-left group flex items-center gap-1.5"
                >
                  <span>Tafí del Valle y las Sierras</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={(e) => handleDestinationClick(e, 'Amaicha del Valle')}
                  className="hover:text-[#222222] transition-colors cursor-pointer text-left group flex items-center gap-1.5"
                >
                  <span>Amaicha del Valle y Ruinas de Quilmes</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={(e) => handleDestinationClick(e, 'Yerba Buena')}
                  className="hover:text-[#222222] transition-colors cursor-pointer text-left group flex items-center gap-1.5"
                >
                  <span>Yerba Buena y San Javier</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={(e) => handleDestinationClick(e, 'Famaillá')}
                  className="hover:text-[#222222] transition-colors cursor-pointer text-left group flex items-center gap-1.5"
                >
                  <span>Famaillá — Capital de la Empanada</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Acerca de Tucumax */}
          <div>
            <h4 className="text-[14px] font-semibold text-[#222222] mb-3">
              Acerca de Tucumax
            </h4>
            <ul className="space-y-2.5 text-[14px] text-[#6a6a6a]">
              <li>
                <button
                  type="button"
                  onClick={(e) => handleInfoClick(e, 'portal_oficial')}
                  className="hover:text-[#222222] transition-colors cursor-pointer text-left"
                >
                  Portal de Turismo Oficial
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={(e) => handleInfoClick(e, 'novedades')}
                  className="hover:text-[#222222] transition-colors cursor-pointer text-left"
                >
                  Nuevas funciones y eventos
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={(e) => handleInfoClick(e, 'cultura')}
                  className="hover:text-[#222222] transition-colors cursor-pointer text-left"
                >
                  Cultura y Tradición Tucumana
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={(e) => handleInfoClick(e, 'prensa')}
                  className="hover:text-[#222222] transition-colors cursor-pointer text-left"
                >
                  Contacto de Prensa
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={(e) => handleInfoClick(e, 'privacidad')}
                  className="hover:text-[#222222] transition-colors cursor-pointer text-left"
                >
                  Privacidad y Términos Legales
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#6a6a6a]">
          <div className="flex flex-wrap items-center gap-2 text-center md:text-left">
            <span>© 2026 Tucumax, Inc.</span>
            <span>•</span>
            <button
              type="button"
              onClick={(e) => handleInfoClick(e, 'privacidad')}
              className="hover:underline cursor-pointer"
            >
              Privacidad
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={(e) => handleInfoClick(e, 'privacidad')}
              className="hover:underline cursor-pointer"
            >
              Términos
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={(e) => handleInfoClick(e, 'portal_oficial')}
              className="hover:underline cursor-pointer"
            >
              Mapa del sitio
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={(e) => handleInfoClick(e, 'portal_oficial')}
              className="hover:underline cursor-pointer"
            >
              Datos de la empresa
            </button>
          </div>

          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={(e) => handleInfoClick(e, 'portal_oficial')}
              className="flex items-center gap-1.5 font-semibold text-[#222222] hover:underline cursor-pointer"
            >
              <Globe className="w-4 h-4" />
              <span>Español (AR)</span>
            </button>
            <span className="font-semibold text-[#222222]">$ ARS</span>
          </div>
        </div>
      </div>

      {/* Unified Informative Modal */}
      <InfoModal
        topicKey={activeInfoTopic}
        onClose={() => setActiveInfoTopic(null)}
      />
    </footer>
  );
};
