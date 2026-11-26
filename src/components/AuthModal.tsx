import React, { useState, useEffect } from 'react';
import { useClient } from '../context/ClientContext';
import {
  X,
  LogIn,
  UserPlus,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Phone,
  Calendar,
  Sparkles,
  AlertCircle,
  FileText,
  Globe,
} from 'lucide-react';

export const AuthModal: React.FC = () => {
  const { isAuthModalOpen, authModalTab, closeAuthModal, loginWithEmail, registerClient } = useClient();

  const [activeTab, setActiveTab] = useState<'login' | 'register'>(authModalTab);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Register form state
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [dniPasaporte, setDniPasaporte] = useState('');
  const [nacionalidad, setNacionalidad] = useState('Argentina');
  const [fechaNacimiento, setFechaNacimiento] = useState('1998-05-15');
  const [genero, setGenero] = useState('Femenino');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [telefono, setTelefono] = useState('');
  const [registerLoading, setRegisterLoading] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(authModalTab);
    setLoginError(null);
    setRegisterError(null);
  }, [authModalTab, isAuthModalOpen]);

  if (!isAuthModalOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setLoginError('Por favor ingresá tu correo y contraseña.');
      return;
    }

    setLoginLoading(true);
    setLoginError(null);
    try {
      await loginWithEmail(loginEmail.trim(), loginPassword);
    } catch (err: any) {
      setLoginError(err.message || 'Correo o contraseña incorrectos.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !nombre.trim() ||
      !apellido.trim() ||
      !dniPasaporte.trim() ||
      !nacionalidad ||
      !fechaNacimiento ||
      !registerEmail.trim() ||
      !registerPassword.trim()
    ) {
      setRegisterError('Por favor completá todos los campos obligatorios (*).');
      return;
    }

    setRegisterLoading(true);
    setRegisterError(null);
    try {
      await registerClient(
        {
          nombre: nombre.trim(),
          apellido: apellido.trim(),
          dni_pasaporte: dniPasaporte.trim(),
          nacionalidad,
          fecha_nacimiento: fechaNacimiento,
          genero,
          activo: true,
        },
        registerPassword,
        registerEmail.trim(),
        telefono.trim() || undefined
      );
    } catch (err: any) {
      setRegisterError(err.message || 'Error al registrar cliente.');
    } finally {
      setRegisterLoading(false);
    }
  };

  const handleSelectDemoAccount = (demoEmail: string) => {
    setLoginEmail(demoEmail);
    setLoginPassword('123456');
    setLoginError(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
      <div
        className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-[#ebebeb] flex flex-col max-h-[92vh]"
        style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.25)' }}
      >
        {/* Header with clean rounded pill switcher and well-aligned close button */}
        <div className="flex items-center justify-between gap-2 px-[18px] py-[16px] sm:px-7 sm:py-5 border-b border-[#ebebeb] bg-white">
          <div className="flex gap-1.5 sm:gap-2 p-1 bg-[#f7f7f7] rounded-full border border-[#ebebeb]">
            <button
              type="button"
              onClick={() => setActiveTab('login')}
              className={`px-3 sm:px-[16px] py-2 sm:py-1.5 text-xs font-semibold rounded-full transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'login'
                  ? 'bg-white text-[#222222] shadow-xs'
                  : 'text-[#6a6a6a] hover:text-[#222222]'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              Ingresar
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('register')}
              className={`px-3 sm:px-[16px] py-2 sm:py-1.5 text-xs font-semibold rounded-full transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'register'
                  ? 'bg-white text-[#222222] shadow-xs'
                  : 'text-[#6a6a6a] hover:text-[#222222]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Crear cuenta
            </button>
          </div>

          {/* Visible Circular Close Button */}
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Cerrar modal"
            className="w-[44px] h-[44px] sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#222222] hover:bg-gray-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5 text-[#222222]" />
          </button>
        </div>

        {/* Modal Body with generous padding and consistent spacing */}
        <div className="p-[20px] sm:p-7 overflow-y-auto">
          {activeTab === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-5">
              {/* Title & Subtitle */}
              <div className="space-y-1">
                <h3 className="text-[22px] font-bold text-[#222222] tracking-tight">
                  ¡Te damos la bienvenida a Tucumax!
                </h3>
                <p className="text-[13px] text-[#6a6a6a] leading-relaxed">
                  Ingresá con tu correo y contraseña para gestionar tus reservas y acceder a tus favoritos.
                </p>
              </div>

              {/* Error Alert */}
              {loginError && (
                <div className="p-3.5 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              {/* Form Fields */}
              <div className="space-y-4">
                {/* Email field */}
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-2 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-[#ff385c]" /> Correo Electrónico
                  </label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="ejemplo@correo.com"
                    className="w-full px-4 py-3 text-sm border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222] placeholder-[#6a6a6a] transition-all"
                  />
                </div>

                {/* Password field with Eye toggle */}
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-2 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#ff385c]" /> Contraseña
                  </label>
                  <div className="relative">
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-4 py-3 pr-11 text-sm border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222] placeholder-[#6a6a6a] transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6a6a6a] hover:text-[#222222] p-1 transition-colors cursor-pointer"
                      title={showLoginPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                    >
                      {showLoginPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Demo Accounts Quick-Fill Box */}
              <div className="p-4 bg-[#f7f7f7] rounded-2xl border border-[#ebebeb] text-[12px] text-[#6a6a6a] space-y-2">
                <div className="font-semibold text-[#222222] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#ff385c]" /> Cuentas demo para probar:
                </div>
                <p className="text-[11px] text-[#6a6a6a]">
                  Hacé clic para autocompletar usuario y contraseña (<strong>123456</strong>):
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {[
                    { label: 'Lucía Ledesma', email: 'lucia.ledesma@example.com' },
                    { label: 'Franco Medina', email: 'franco.medina@example.com' },
                    { label: 'Matías Acosta', email: 'matias.acosta@example.com' },
                  ].map((demo) => (
                    <button
                      key={demo.email}
                      type="button"
                      onClick={() => handleSelectDemoAccount(demo.email)}
                      className="px-3 py-1.5 bg-white border border-[#ebebeb] hover:border-[#222222] text-[#222222] font-medium rounded-lg transition-colors cursor-pointer text-xs shadow-2xs hover:shadow-xs active:scale-98"
                    >
                      {demo.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={loginLoading}
                className="w-full min-h-[48px] py-3.5 bg-[#ff385c] hover:bg-[#e00b41] text-white font-semibold text-sm rounded-xl transition-all shadow-sm disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 active:scale-98"
              >
                {loginLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Verificando credenciales...</span>
                  </>
                ) : (
                  <span>Continuar</span>
                )}
              </button>

              {/* Bottom switch link */}
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('register')}
                  className="text-xs text-[#ff385c] hover:underline font-semibold cursor-pointer"
                >
                  ¿No tenés cuenta todavía? Creá una aquí
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-5">
              {/* Title & Subtitle */}
              <div className="space-y-1">
                <h3 className="text-[22px] font-bold text-[#222222] tracking-tight">
                  Creá tu cuenta de turista
                </h3>
                <p className="text-[13px] text-[#6a6a6a] leading-relaxed">
                  Completá tus datos para realizar reservas inmediatas de hoteles, restaurantes y eventos en Tucumán.
                </p>
              </div>

              {/* Error Alert */}
              {registerError && (
                <div className="p-3.5 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <span>{registerError}</span>
                </div>
              )}

              {/* Form Fields */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-2">
                      Nombre *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={45}
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      placeholder="Sofía"
                      className="w-full px-4 py-3 text-sm border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222] transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-2">
                      Apellido *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={45}
                      value={apellido}
                      onChange={(e) => setApellido(e.target.value)}
                      placeholder="Gómez"
                      className="w-full px-4 py-3 text-sm border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222] transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-2 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-[#ff385c]" /> Correo Electrónico *
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={45}
                    value={registerEmail}
                    onChange={(e) => setRegisterEmail(e.target.value)}
                    placeholder="sofia.gomez@example.com"
                    className="w-full px-4 py-3 text-sm border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222] transition-all"
                  />
                </div>

                {/* Password field with Eye toggle */}
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-2 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#ff385c]" /> Contraseña *
                  </label>
                  <div className="relative">
                    <input
                      type={showRegisterPassword ? 'text' : 'password'}
                      required
                      value={registerPassword}
                      onChange={(e) => setRegisterPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="w-full px-4 py-3 pr-11 text-sm border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222] transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6a6a6a] hover:text-[#222222] p-1 transition-colors cursor-pointer"
                      title={showRegisterPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                    >
                      {showRegisterPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-2 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#6a6a6a]" /> Fecha Nac. *
                    </label>
                    <input
                      type="date"
                      required
                      max={new Date().toISOString().split('T')[0]}
                      value={fechaNacimiento}
                      onChange={(e) => setFechaNacimiento(e.target.value)}
                      className="w-full px-4 py-3 text-sm border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222] transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-2">
                      Género
                    </label>
                    <select
                      value={genero}
                      onChange={(e) => setGenero(e.target.value)}
                      className="w-full px-4 py-3 text-sm border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222] transition-all"
                    >
                      <option value="Femenino">Femenino</option>
                      <option value="Masculino">Masculino</option>
                      <option value="No binario">No binario</option>
                      <option value="Otro">Otro</option>
                    </select>
                  </div>
                </div>

                {/* DNI / Pasaporte and Nacionalidad */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-2 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-[#ff385c]" /> DNI / Pasaporte *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={30}
                      value={dniPasaporte}
                      onChange={(e) => setDniPasaporte(e.target.value)}
                      placeholder="Ej: 42.123.456 o AAB123456"
                      className="w-full px-4 py-3 text-sm border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222] transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-2 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-[#6a6a6a]" /> Nacionalidad *
                    </label>
                    <select
                      value={nacionalidad}
                      onChange={(e) => setNacionalidad(e.target.value)}
                      className="w-full px-4 py-3 text-sm border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222] transition-all"
                    >
                      <option value="Argentina">Argentina</option>
                      <option value="Brasil">Brasil</option>
                      <option value="Uruguay">Uruguay</option>
                      <option value="Chile">Chile</option>
                      <option value="España">España</option>
                      <option value="Estados Unidos">Estados Unidos</option>
                      <option value="Paraguay">Paraguay</option>
                      <option value="Bolivia">Bolivia</option>
                      <option value="Perú">Perú</option>
                      <option value="Colombia">Colombia</option>
                      <option value="Otro">Otro</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-2 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[#6a6a6a]" /> Teléfono móvil
                  </label>
                  <input
                    type="tel"
                    maxLength={45}
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    placeholder="+54 9 381 555-1234"
                    className="w-full px-4 py-3 text-sm border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222] transition-all"
                  />
                </div>
              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={registerLoading}
                className="w-full min-h-[48px] py-3.5 bg-[#ff385c] hover:bg-[#e00b41] text-white font-semibold text-sm rounded-xl transition-all shadow-sm disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 active:scale-98"
              >
                {registerLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Creando tu cuenta...</span>
                  </>
                ) : (
                  <span>Crear cuenta y comenzar</span>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
