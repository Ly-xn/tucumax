import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  Mail,
  Phone,
  CreditCard,
  FileText,
  Globe,
  Calendar,
  Save,
  Plus,
  Trash2,
  AlertCircle,
  ShieldCheck,
  Building2,
} from 'lucide-react';
import { useClient } from '../context/ClientContext';
import * as api from '../services/api';

export const ProfileModal: React.FC = () => {
  const { currentClient, isProfileModalOpen, closeProfileModal, refreshCurrentClient, showToast } =
    useClient();

  const [activeTab, setActiveTab] = useState<'personal' | 'contacto' | 'pagos'>('personal');

  // Personal data state
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [dniPasaporte, setDniPasaporte] = useState('');
  const [nacionalidad, setNacionalidad] = useState('Argentina');
  const [fechaNacimiento, setFechaNacimiento] = useState('');
  const [genero, setGenero] = useState('Femenino');
  const [isSavingPersonal, setIsSavingPersonal] = useState(false);
  const [personalError, setPersonalError] = useState<string | null>(null);

  // New contact state
  const [newEmail, setNewEmail] = useState('');
  const [isAddingEmail, setIsAddingEmail] = useState(false);
  const [newPhone, setNewPhone] = useState('');
  const [isAddingPhone, setIsAddingPhone] = useState(false);

  // New payment method state
  const [selectedMetodoTipo, setSelectedMetodoTipo] = useState('Tarjeta de crédito');
  const [detalleTarjeta, setDetalleTarjeta] = useState('');
  const [isAddingPago, setIsAddingPago] = useState(false);

  useEffect(() => {
    if (currentClient) {
      setNombre(currentClient.nombre || '');
      setApellido(currentClient.apellido || '');
      setDniPasaporte(currentClient.dni_pasaporte || '');
      setNacionalidad(currentClient.nacionalidad || 'Argentina');
      setFechaNacimiento(currentClient.fecha_nacimiento || '');
      setGenero(currentClient.genero || 'Femenino');
    }
  }, [currentClient, isProfileModalOpen]);

  if (!isProfileModalOpen || !currentClient) return null;

  // 1. Save personal data
  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !apellido.trim() || !dniPasaporte.trim() || !fechaNacimiento) {
      setPersonalError('Completá todos los campos requeridos (*).');
      return;
    }

    setIsSavingPersonal(true);
    setPersonalError(null);
    try {
      await api.updateCliente(currentClient.id_cliente, {
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        dni_pasaporte: dniPasaporte.trim(),
        nacionalidad: nacionalidad.trim(),
        fecha_nacimiento: fechaNacimiento,
        genero,
      });
      await refreshCurrentClient();
      showToast('Datos personales actualizados correctamente.', 'success');
    } catch (err: any) {
      setPersonalError(err.message || 'Error al actualizar los datos personales.');
    } finally {
      setIsSavingPersonal(false);
    }
  };

  // 2. Add and delete emails
  const handleAddEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim()) return;

    setIsAddingEmail(true);
    try {
      await api.addClienteEmail({
        id_cliente: currentClient.id_cliente,
        email: newEmail.trim().toLowerCase(),
      });
      setNewEmail('');
      await refreshCurrentClient();
      showToast('Correo electrónico agregado con éxito.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Error al agregar el correo.', 'error');
    } finally {
      setIsAddingEmail(false);
    }
  };

  const handleDeleteEmail = async (idEmail: number) => {
    if ((currentClient.emails || []).length <= 1) {
      showToast('Debes mantener al menos un correo principal de contacto.', 'error');
      return;
    }

    try {
      await api.deleteClienteEmail(currentClient.id_cliente, idEmail);
      await refreshCurrentClient();
      showToast('Correo eliminado.', 'info');
    } catch (err: any) {
      showToast(err.message || 'Error al eliminar el correo.', 'error');
    }
  };

  // 3. Add and delete phones
  const handleAddPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhone.trim()) return;

    setIsAddingPhone(true);
    try {
      await api.addClienteTelefono({
        id_cliente: currentClient.id_cliente,
        nro_telefono: newPhone.trim(),
      });
      setNewPhone('');
      await refreshCurrentClient();
      showToast('Teléfono de contacto agregado con éxito.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Error al agregar el teléfono.', 'error');
    } finally {
      setIsAddingPhone(false);
    }
  };

  const handleDeletePhone = async (idTelefono: number) => {
    try {
      await api.deleteClienteTelefono(currentClient.id_cliente, idTelefono);
      await refreshCurrentClient();
      showToast('Teléfono eliminado.', 'info');
    } catch (err: any) {
      showToast(err.message || 'Error al eliminar el teléfono.', 'error');
    }
  };

  // 4. Add and delete payment methods
  const handleAddMedioPago = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAddingPago(true);

    let nombreFinal = selectedMetodoTipo;
    if (detalleTarjeta.trim()) {
      nombreFinal = `${selectedMetodoTipo} •••• ${detalleTarjeta.trim()}`;
    }

    try {
      await api.addClienteMedioPago({
        id_cliente: currentClient.id_cliente,
        nombre_metodo: nombreFinal,
      });
      setDetalleTarjeta('');
      await refreshCurrentClient();
      showToast('Medio de pago asociado exitosamente.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Error al asociar el medio de pago.', 'error');
    } finally {
      setIsAddingPago(false);
    }
  };

  const handleDeleteMedioPago = async (idMedio: number) => {
    try {
      await api.deleteClienteMedioPago(currentClient.id_cliente, idMedio);
      await refreshCurrentClient();
      showToast('Medio de pago eliminado.', 'info');
    } catch (err: any) {
      showToast(err.message || 'Error al eliminar el medio de pago.', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fade-in">
      <div
        className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl border border-[#ebebeb] flex flex-col max-h-[90vh]"
        style={{ boxShadow: '0 12px 40px rgba(0,0,0,0.22)' }}
      >
        {/* Header with generous symmetric padding */}
        <div className="flex items-center justify-between px-[20px] py-[16px] sm:px-7 sm:py-5 border-b border-[#ebebeb] bg-white sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#ff385c] bg-red-50 px-3 py-1 rounded-full inline-flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              <span>Perfil de Viajero</span>
            </span>
            <span className="text-xs text-[#6a6a6a] hidden sm:inline">• Cuenta verificada</span>
          </div>

          <button
            type="button"
            onClick={closeProfileModal}
            className="w-[44px] h-[44px] sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#222222] hover:bg-gray-100 transition-colors cursor-pointer shrink-0"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab navigation bar */}
        <div className="px-[20px] sm:px-7 pt-3 pb-2.5 border-b border-[#ebebeb] bg-white flex gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab('personal')}
            className={`px-[16px] py-2 min-h-[40px] text-xs font-semibold rounded-full transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'personal'
                ? 'bg-[#222222] text-white shadow-xs'
                : 'text-[#6a6a6a] hover:text-[#222222] hover:bg-gray-100'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Datos Personales</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('contacto')}
            className={`px-[16px] py-2 min-h-[40px] text-xs font-semibold rounded-full transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'contacto'
                ? 'bg-[#222222] text-white shadow-xs'
                : 'text-[#6a6a6a] hover:text-[#222222] hover:bg-gray-100'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Contacto</span>
            <span className="text-[10px] px-1.5 py-0.2 bg-gray-200 text-gray-700 rounded-full font-bold">
              {(currentClient.emails?.length || 0) + (currentClient.telefonos?.length || 0)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('pagos')}
            className={`px-[16px] py-2 min-h-[40px] text-xs font-semibold rounded-full transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'pagos'
                ? 'bg-[#222222] text-white shadow-xs'
                : 'text-[#6a6a6a] hover:text-[#222222] hover:bg-gray-100'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Medios de Pago</span>
            <span className="text-[10px] px-1.5 py-0.2 bg-gray-200 text-gray-700 rounded-full font-bold">
              {currentClient.medios_pago?.length || 0}
            </span>
          </button>
        </div>

        {/* Scrollable body content */}
        <div className="overflow-y-auto p-[20px] sm:p-7 space-y-6">
          {/* TAB 1: DATOS PERSONALES */}
          {activeTab === 'personal' && (
            <form onSubmit={handleSavePersonal} className="space-y-5">
              <div>
                <h3 className="text-base font-bold text-[#222222]">Información personal</h3>
                <p className="text-xs text-[#6a6a6a]">
                  Tus datos se usan para la emisión de vouchers y la confirmación de reservas oficiales en Tucumán.
                </p>
              </div>

              {personalError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{personalError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1.5">
                    Nombre *
                  </label>
                  <input
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1.5">
                    Apellido *
                  </label>
                  <input
                    type="text"
                    required
                    value={apellido}
                    onChange={(e) => setApellido(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1.5 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#ff385c]" /> DNI / Pasaporte *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={dniPasaporte}
                    onChange={(e) => setDniPasaporte(e.target.value)}
                    placeholder="Ej. 42.123.456 o AAB123456"
                    className="w-full px-4 py-2.5 text-sm border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1.5 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-[#6a6a6a]" /> Nacionalidad *
                  </label>
                  <select
                    value={nacionalidad}
                    onChange={(e) => setNacionalidad(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222]"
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1.5 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#6a6a6a]" /> Fecha de Nacimiento *
                  </label>
                  <input
                    type="date"
                    required
                    max={new Date().toISOString().split('T')[0]}
                    value={fechaNacimiento}
                    onChange={(e) => setFechaNacimiento(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1.5">
                    Género
                  </label>
                  <select
                    value={genero}
                    onChange={(e) => setGenero(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222]"
                  >
                    <option value="Femenino">Femenino</option>
                    <option value="Masculino">Masculino</option>
                    <option value="No binario">No binario</option>
                    <option value="Otro">Otro</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingPersonal}
                  className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-[#ff385c] hover:bg-[#e00b41] text-white text-xs font-bold rounded-xl transition-all shadow-sm hover:shadow-md disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 active:scale-98"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSavingPersonal ? 'Guardando...' : 'Guardar cambios personales'}</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: DATOS DE CONTACTO */}
          {activeTab === 'contacto' && (
            <div className="space-y-8">
              {/* Emails section */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold text-[#222222] flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#ff385c]" />
                    <span>Correos Electrónicos</span>
                  </h3>
                  <p className="text-xs text-[#6a6a6a]">
                    Direcciones donde recibís vouchers, comprobantes y notificaciones de viaje.
                  </p>
                </div>

                <div className="space-y-2">
                  {(currentClient.emails || []).map((em, idx) => (
                    <div
                      key={em.id_email}
                      className="p-3.5 rounded-2xl border border-[#ebebeb] bg-[#f7f7f7] flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center border border-[#ebebeb]">
                          <Mail className="w-3.5 h-3.5 text-[#222222]" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[#222222]">{em.email}</p>
                          {idx === 0 && (
                            <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full">
                              Principal para inicio de sesión
                            </span>
                          )}
                        </div>
                      </div>

                      {(currentClient.emails || []).length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteEmail(em.id_email)}
                          className="w-8 h-8 rounded-full flex items-center justify-center text-[#6a6a6a] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          title="Eliminar correo"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Form to add email */}
                <form onSubmit={handleAddEmail} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="Nuevo correo electrónico..."
                    className="flex-1 min-h-[44px] px-[16px] py-2.5 text-sm sm:text-xs border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222]"
                  />
                  <button
                    type="submit"
                    disabled={isAddingEmail || !newEmail.trim()}
                    className="w-full sm:w-auto min-h-[44px] px-[16px] py-2.5 bg-[#222222] hover:bg-black text-white text-xs font-semibold rounded-xl transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar correo</span>
                  </button>
                </form>
              </div>

              {/* Phones section */}
              <div className="space-y-4 pt-4 border-t border-[#ebebeb]">
                <div>
                  <h3 className="text-base font-bold text-[#222222] flex items-center gap-2">
                    <Phone className="w-4 h-4 text-[#ff385c]" />
                    <span>Teléfonos de Contacto</span>
                  </h3>
                  <p className="text-xs text-[#6a6a6a]">
                    Para coordinación directa con anfitriones y guías turísticos.
                  </p>
                </div>

                <div className="space-y-2">
                  {(currentClient.telefonos || []).length === 0 ? (
                    <p className="text-xs text-[#6a6a6a] italic">No tenés teléfonos registrados.</p>
                  ) : (
                    (currentClient.telefonos || []).map((tel) => (
                      <div
                        key={tel.id_telefono}
                        className="p-3.5 rounded-2xl border border-[#ebebeb] bg-[#f7f7f7] flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center border border-[#ebebeb]">
                            <Phone className="w-3.5 h-3.5 text-[#222222]" />
                          </div>
                          <span className="text-sm font-semibold text-[#222222]">
                            {tel.nro_telefono}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeletePhone(tel.id_telefono)}
                          className="w-8 h-8 rounded-full flex items-center justify-center text-[#6a6a6a] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          title="Eliminar teléfono"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {/* Form to add phone */}
                <form onSubmit={handleAddPhone} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="tel"
                    required
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="Ej. +54 9 381 555-1234"
                    className="flex-1 min-h-[44px] px-[16px] py-2.5 text-sm sm:text-xs border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222]"
                  />
                  <button
                    type="submit"
                    disabled={isAddingPhone || !newPhone.trim()}
                    className="w-full sm:w-auto min-h-[44px] px-[16px] py-2.5 bg-[#222222] hover:bg-black text-white text-xs font-semibold rounded-xl transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar teléfono</span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 3: MEDIOS DE PAGO */}
          {activeTab === 'pagos' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-bold text-[#222222] flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#ff385c]" />
                  <span>Tus métodos de pago guardados</span>
                </h3>
                <p className="text-xs text-[#6a6a6a]">
                  Guardá tus tarjetas y billeteras para confirmar reservas al instante estilo Despegar o Airbnb.
                </p>
              </div>

              {/* Saved cards list */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(currentClient.medios_pago || []).length === 0 ? (
                  <div className="sm:col-span-2 p-6 rounded-2xl border border-dashed border-[#ebebeb] text-center text-xs text-[#6a6a6a]">
                    No tenés ningún medio de pago guardado. Agregá uno a continuación para reservar más rápido.
                  </div>
                ) : (
                  (currentClient.medios_pago || []).map((mp) => {
                    const isMP = mp.nombre_metodo.toLowerCase().includes('mercado');
                    const isTransfer = mp.nombre_metodo.toLowerCase().includes('transferencia');

                    return (
                      <div
                        key={mp.id_medio}
                        className="p-4 rounded-2xl border border-[#ebebeb] bg-gradient-to-br from-white to-[#fbfbfb] shadow-2xs flex flex-col justify-between h-[110px] relative group hover:border-[#c1c1c1] transition-all"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-xs font-bold text-[#222222]">
                            {isMP ? (
                              <span className="w-6 h-6 rounded-md bg-sky-500 text-white text-[10px] flex items-center justify-center font-black">
                                MP
                              </span>
                            ) : isTransfer ? (
                              <Building2 className="w-5 h-5 text-indigo-600" />
                            ) : (
                              <CreditCard className="w-5 h-5 text-[#ff385c]" />
                            )}
                            <span className="truncate max-w-[170px]">{mp.nombre_metodo}</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDeleteMedioPago(mp.id_medio)}
                            className="w-7 h-7 rounded-full flex items-center justify-center text-[#6a6a6a] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                            title="Eliminar medio de pago"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-[#6a6a6a]">
                          <span className="flex items-center gap-1 text-emerald-600 font-medium">
                            <ShieldCheck className="w-3.5 h-3.5" /> Activo y verificado
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Form to add a new payment method */}
              <div className="p-5 rounded-2xl border border-[#ebebeb] bg-[#f7f7f7] space-y-4">
                <h4 className="text-xs font-bold text-[#222222] uppercase tracking-wider">
                  Agregar nuevo medio de pago
                </h4>

                <form onSubmit={handleAddMedioPago} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#222222] mb-1">
                        Tipo de medio de pago
                      </label>
                      <select
                        value={selectedMetodoTipo}
                        onChange={(e) => setSelectedMetodoTipo(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-xs border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222]"
                      >
                        <option value="Tarjeta de crédito">Tarjeta de crédito</option>
                        <option value="Tarjeta de débito">Tarjeta de débito</option>
                        <option value="Mercado Pago">Mercado Pago</option>
                        <option value="Transferencia Bancaria">Transferencia Bancaria</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#222222] mb-1">
                        Últimos 4 dígitos o alias (opcional)
                      </label>
                      <input
                        type="text"
                        maxLength={10}
                        value={detalleTarjeta}
                        onChange={(e) => setDetalleTarjeta(e.target.value)}
                        placeholder="Ej. 4289 o Principal"
                        className="w-full px-3.5 py-2.5 text-xs border border-[#ebebeb] rounded-xl focus:outline-none focus:border-[#222222] bg-white text-[#222222]"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={isAddingPago}
                      className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-[#ff385c] hover:bg-[#e00b41] text-white text-xs font-bold rounded-xl transition-all shadow-sm hover:shadow-md disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5 active:scale-98"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isAddingPago ? 'Guardando...' : 'Asociar medio de pago'}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>

        {/* Modal footer */}
        <div className="p-[16px] sm:p-5 border-t border-[#ebebeb] bg-white flex justify-end">
          <button
            type="button"
            onClick={closeProfileModal}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-[#222222] hover:bg-black text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm active:scale-98"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
};
