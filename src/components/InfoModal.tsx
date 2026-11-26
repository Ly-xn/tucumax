import React from 'react';
import {
  X,
  HelpCircle,
  Shield,
  HeartHandshake,
  CheckCircle2,
  Users,
  Compass,
  Sparkles,
  BookOpen,
  PhoneCall,
  Scale,
} from 'lucide-react';

export interface InfoModalData {
  title: string;
  category: string;
  paragraphs: string[];
  iconType?:
    | 'help'
    | 'shield'
    | 'access'
    | 'cancel'
    | 'community'
    | 'portal'
    | 'sparkles'
    | 'culture'
    | 'press'
    | 'legal';
  highlight?: string;
}

export const INFO_TOPICS: Record<string, InfoModalData> = {
  ayuda: {
    title: 'Centro de Ayuda al Turista',
    category: 'Asistencia al Viajero',
    iconType: 'help',
    paragraphs: [
      'En Tucumax acompañamos a cada turista en todas las etapas de su aventura por el Jardín de la República. Nuestro equipo de atención local brinda asesoramiento personalizado sobre reservas de alojamientos, gastronomía regional, recorridos históricos y conexiones de transporte en toda la provincia.',
      'Brindamos información en tiempo real sobre el estado de transitabilidad de los caminos de montaña (como la emblemática Ruta Provincial 307 hacia los Valles Calchaquíes), alertas meteorológicas y sugerencias prácticas de equipamiento según la época del año.',
      'Ante cualquier eventualidad con tu check-in, cambios imprevistos en tu itinerario o consultas sobre pagos, disponés de canales de contacto directo las 24 horas y puntos de consulta en los principales centros turísticos de Tucumán.',
    ],
    highlight: 'Mesa de soporte turístico: ayuda@tucumax.tur.ar • Atención continua 24/7.',
  },
  seguridad: {
    title: 'AirCover para Tucumax',
    category: 'Garantía y Protección Total',
    iconType: 'shield',
    paragraphs: [
      'AirCover para Tucumax es nuestra cobertura integral de protección, incluida automáticamente y sin ningún costo adicional en cada reserva confirmada a través de la plataforma.',
      'Garantía de protección de reserva: Si un anfitrión o establecimiento hotelero cancela tu reserva en los 30 días previos a tu llegada, o si las instalaciones difieren sustancialmente de lo acordado, nuestro equipo te reubica de inmediato en un alojamiento de igual o mayor categoría, o te reembolsa el 100% de tu dinero.',
      'Línea de seguridad de emergencia: Contás con atención prioritaria las 24 horas ante emergencias de acceso o inconvenientes graves durante tu estadía para que solo te dediques a disfrutar de los paisajes y la calidez tucumana.',
    ],
    highlight: 'Protección integral asegurada en el 100% de tus reservas en Tucumax.',
  },
  accesibilidad: {
    title: 'Apoyo a personas con discapacidad',
    category: 'Turismo Inclusivo y Accesible',
    iconType: 'access',
    paragraphs: [
      'En Tucumax promovemos un turismo sin barreras. Creemos que la riqueza histórica, natural y cultural de nuestra provincia debe estar al alcance de todos los visitantes.',
      'Trabajamos activamente auditando hoteles, restaurantes y centros recreativos para verificar la presencia de rampas de acceso reglamentarias, ascensores amplios, habitaciones adaptadas y baños accesibles.',
      'En la Casa Histórica de la Independencia y en los principales museos provinciales impulsamos recorridos con señalética accesible, códigos QR con audioguías descriptivas y accesos facilitados para personas con movilidad reducida.',
    ],
    highlight: 'Experiencias adaptadas y accesibilidad garantizada en atractivos certificados.',
  },
  cancelacion: {
    title: 'Políticas de cancelación flexibles',
    category: 'Términos y Condiciones de Reserva',
    iconType: 'cancel',
    paragraphs: [
      'Sabemos que los planes de viaje a las sierras o las vacaciones familiares pueden variar por motivos climáticos o personales. Por eso, en Tucumax promovemos políticas de cancelación transparentes y justas.',
      'La gran mayoría de los alojamientos, mesas gastronómicas y circuitos turísticos adheridos permiten cancelación sin costo hasta 48 horas antes del horario fijado. Al solicitarla dentro del plazo, el reembolso se procesa de forma automática a tu medio de pago original.',
      'Todas las condiciones particulares están siempre visibles antes de confirmar la reserva y podés gestionar cancelaciones o reprogramaciones directamente desde la sección "Mis Reservas" con un solo clic.',
    ],
    highlight: 'Reembolsos automáticos y directos sin cargos ocultos ni letra chica.',
  },
  vecindario: {
    title: 'Reclamos de vecinos y residentes',
    category: 'Convivencia y Sostenibilidad',
    iconType: 'community',
    paragraphs: [
      'El turismo sostenible se basa en el respeto mutuo entre viajeros y la comunidad local. En Tucumax velamos por el bienestar y la tranquilidad de los vecinos de cada barrio y localidad tucumana.',
      'Si residís en las inmediaciones de una propiedad registrada en Tucumax y detectás situaciones que vulneren las normas de convivencia (ruidos excesivos fuera de horario, dificultades de estacionamiento o conductas inapropiadas), podés canalizar tu aviso confidencial aquí.',
      'Nuestro equipo de mediación comunitaria actúa inmediatamente con el anfitrión responsable. Los establecimientos que no respeten las normas de vecindad son apercibidos o suspendidos de la plataforma.',
    ],
    highlight: 'Canal de convivencia vecinal: convivencia@tucumax.tur.ar • Respuesta en el día.',
  },
  portal_oficial: {
    title: 'Portal de Turismo Oficial',
    category: 'Institucional Tucumax',
    iconType: 'portal',
    paragraphs: [
      'Tucumax es la plataforma turística provincial creada para centralizar la oferta de alojamientos, gastronomía regional, circuitos guiados y festivales en una interfaz web ágil y moderna.',
      'Coordinamos esfuerzos con el Ente Autárquico Tucumán Turismo y municipios de toda la provincia para promover las rutas del vino calchaquí, el camino del artesano, el turismo de naturaleza en las yungas y el legado histórico de nuestra gesta patria.',
      'Garantizamos reservas con tarifas congeladas, información de disponibilidad en tiempo real y conexión directa con prestadores turísticos habilitados.',
    ],
    highlight: 'La plataforma que impulsa el turismo y la economía regional de Tucumán.',
  },
  novedades: {
    title: 'Nuevas funciones y eventos',
    category: 'Innovación en la Plataforma',
    iconType: 'sparkles',
    paragraphs: [
      'Evolucionamos continuamente para brindarte la mejor experiencia digital. En nuestra versión actual integramos la reserva de itinerarios compuestos (paquetes con hotel, restaurante, entradas a eventos y circuitos bajo un solo viaje unificado).',
      'Incorporamos además la actualización reactiva en tiempo real del promedio de calificaciones de otros viajeros y un buscador interactivo por localidades tucumanas.',
      'Mantenemos actualizada la cartelera de grandes festividades provinciales: Septiembre Musical, la Fiesta Nacional de la Empanada en Famaillá, el Festival de la Verdura en El Mollar y las tradicionales ferias artesanales de Tafí del Valle.',
    ],
    highlight: 'Versión Tucumax Web 2.0 activa con itinerarios compuestos y calificaciones en vivo.',
  },
  cultura: {
    title: 'Cultura y Tradición Tucumana',
    category: 'Patrimonio e Identidad',
    iconType: 'culture',
    paragraphs: [
      'Tucumán es la cuna de la Independencia Argentina de 1816 y una tierra de profunda raigambre folclórica, tierra de poetas, cantores como Mercedes Sosa y Atahualpa Yupanqui, y artesanos de la piedra y la lana.',
      'Desde los ancestrales homenajes a la Pachamama en Amaicha del Valle hasta las concurridas peñas folclóricas de la capital, nuestra provincia celebra con orgullo sus tradiciones criollas y andinas.',
      'La gastronomía es otro de nuestros mayores emblemas: la clásica empanada tucumana cortada a cuchillo con trece repulgues, el tradicional sándwich de milanesa, el locro norteño y los quesillos con dulce de cayote te esperan en cada parada de tu viaje.',
    ],
    highlight: 'Historia viva, folclore norteño y la cocina más premiada del país.',
  },
  prensa: {
    title: 'Contacto de Prensa',
    category: 'Comunicaciones y Medios',
    iconType: 'press',
    paragraphs: [
      'El departamento de prensa y comunicación institucional de Tucumax asiste a periodistas, redactores de turismo, fotógrafos y medios audiovisuales de todo el país.',
      'Elaboramos informes periódicos con índices de reservas, tendencias de ocupación durante fines de semana largos y el impacto económico del turismo en los destinos del interior de la provincia.',
      'Para solicitudes de entrevistas con voceros oficiales, material gráfico de prensa en alta resolución o acreditaciones para festivales auspiciados, contactate con nuestra casilla de prensa.',
    ],
    highlight: 'Oficina de prensa: prensa@tucumax.tur.ar • Coordinación de medios y acreditaciones.',
  },
  privacidad: {
    title: 'Privacidad y Términos Legales',
    category: 'Seguridad y Marco Legal',
    iconType: 'legal',
    paragraphs: [
      'En Tucumax la protección de tus datos personales es prioritaria. Cumplimos de manera estricta con la Ley Nacional N° 25.326 de Protección de los Datos Personales de la República Argentina y estándares de cifrado seguro de extremo a extremo.',
      'Tus credenciales de usuario y medios de pago se almacenan con algoritmos de hashing seguro (SHA-256) y nunca se comparten con terceros con fines comerciales.',
      'Tucumax opera con prestadores inscriptos en el Registro de Turismo Provincial. Todas las operaciones se realizan en moneda de curso legal (ARS) con precio final detallado y comprobante de reserva garantizado.',
    ],
    highlight: 'Tucumax S.A. • CUIT 30-71829482-4 • San Miguel de Tucumán, Argentina.',
  },
};

interface InfoModalProps {
  topicKey: string | null;
  onClose: () => void;
}

export const InfoModal: React.FC<InfoModalProps> = ({ topicKey, onClose }) => {
  if (!topicKey) return null;

  const data = INFO_TOPICS[topicKey] || INFO_TOPICS.ayuda;

  const getIcon = () => {
    switch (data.iconType) {
      case 'help':
        return <HelpCircle className="w-5 h-5 text-[#ff385c]" />;
      case 'shield':
        return <Shield className="w-5 h-5 text-[#ff385c]" />;
      case 'access':
        return <HeartHandshake className="w-5 h-5 text-[#ff385c]" />;
      case 'cancel':
        return <CheckCircle2 className="w-5 h-5 text-[#ff385c]" />;
      case 'community':
        return <Users className="w-5 h-5 text-[#ff385c]" />;
      case 'portal':
        return <Compass className="w-5 h-5 text-[#ff385c]" />;
      case 'sparkles':
        return <Sparkles className="w-5 h-5 text-[#ff385c]" />;
      case 'culture':
        return <BookOpen className="w-5 h-5 text-[#ff385c]" />;
      case 'press':
        return <PhoneCall className="w-5 h-5 text-[#ff385c]" />;
      case 'legal':
      default:
        return <Scale className="w-5 h-5 text-[#ff385c]" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fade-in">
      <div
        className="bg-white rounded-3xl w-full max-w-xl overflow-hidden shadow-2xl border border-[#ebebeb] flex flex-col max-h-[90vh]"
        style={{ boxShadow: '0 12px 40px rgba(0,0,0,0.22)' }}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between px-[20px] py-[16px] sm:px-7 sm:py-5 border-b border-[#ebebeb] bg-white sticky top-0 z-10">
          <div className="flex items-center gap-2 truncate">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#ff385c] bg-red-50 px-3 py-1 rounded-full inline-flex items-center gap-1.5">
              {getIcon()}
              <span>{data.category}</span>
            </span>
          </div>

          <button
            onClick={onClose}
            className="w-[44px] h-[44px] sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#222222] hover:bg-gray-100 transition-colors cursor-pointer shrink-0"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="overflow-y-auto p-[20px] sm:p-7 space-y-4">
          <h2 className="text-[22px] sm:text-[24px] font-bold text-[#222222] leading-tight">
            {data.title}
          </h2>

          <div className="space-y-3 pt-1 text-[13px] sm:text-[14px] text-[#484848] leading-relaxed">
            {data.paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>

          {/* Highlight Card */}
          {data.highlight && (
            <div className="mt-4 p-4 rounded-2xl bg-[#f7f7f7] border border-[#ebebeb] text-xs font-medium text-[#222222] flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#ff385c] shrink-0" />
              <span>{data.highlight}</span>
            </div>
          )}
        </div>

        {/* Footer with action */}
        <div className="p-[16px] sm:p-5 border-t border-[#ebebeb] bg-white flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-[#222222] hover:bg-black text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm hover:shadow-md active:scale-98"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};
