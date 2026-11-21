import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { ClienteDetalle, ClienteCreate } from '../types';
import * as api from '../services/api';

interface ToastInfo {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface ClientContextType {
  currentClient: ClienteDetalle | null;
  isLoadingAuth: boolean;
  isAuthModalOpen: boolean;
  authModalTab: 'login' | 'register';
  openAuthModal: (tab?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  isProfileModalOpen: boolean;
  openProfileModal: () => void;
  closeProfileModal: () => void;
  refreshCurrentClient: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<boolean>;
  registerClient: (
    data: Omit<ClienteCreate, 'password' | 'email'>,
    password: string,
    email: string,
    telefono?: string
  ) => Promise<void>;
  logout: () => void;
  wishlist: number[];
  toggleWishlist: (id: number) => void;
  isWishlisted: (id: number) => boolean;
  toasts: ToastInfo[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const ClientContext = createContext<ClientContextType | undefined>(undefined);

export const ClientProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentClient, setCurrentClient] = useState<ClienteDetalle | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Wishlist in localStorage
  const [wishlist, setWishlist] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('tucumax_wishlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Toasts
  const [toasts, setToasts] = useState<ToastInfo[]>([]);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const toggleWishlist = (id: number) => {
    setWishlist((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      localStorage.setItem('tucumax_wishlist', JSON.stringify(next));
      return next;
    });
  };

  const isWishlisted = (id: number) => wishlist.includes(id);

  // Restore session from localStorage on startup
  useEffect(() => {
    const savedClientId = localStorage.getItem('tucumax_logged_client_id');
    if (savedClientId) {
      const id = parseInt(savedClientId, 10);
      if (!isNaN(id)) {
        setIsLoadingAuth(true);
        api
          .getCliente(id)
          .then((client) => {
            setCurrentClient(client);
          })
          .catch(() => {
            localStorage.removeItem('tucumax_logged_client_id');
          })
          .finally(() => {
            setIsLoadingAuth(false);
          });
      }
    }
  }, []);

  const loginWithEmail = async (email: string, password: string): Promise<boolean> => {
    setIsLoadingAuth(true);
    try {
      const clientLogin = await api.login({
        email: email.trim(),
        password,
      });

      setCurrentClient(clientLogin);
      localStorage.setItem('tucumax_logged_client_id', clientLogin.id_cliente.toString());
      showToast(`¡Hola de nuevo, ${clientLogin.nombre}! Sesión iniciada.`, 'success');
      setIsAuthModalOpen(false);
      return true;
    } catch (err: any) {
      let msg = 'Error al iniciar sesión';
      if (err.status === 401 || err.message?.toLowerCase().includes('credenciales')) {
        msg = 'Correo o contraseña incorrectos';
      } else if (err.message) {
        msg = err.message;
      }
      showToast(msg, 'error');
      const customErr: any = new Error(msg);
      customErr.status = err.status;
      throw customErr;
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const refreshCurrentClient = useCallback(async () => {
    if (!currentClient) return;
    try {
      const updated = await api.getCliente(currentClient.id_cliente);
      setCurrentClient(updated);
    } catch (e) {
      console.warn('Error refreshing client details:', e);
    }
  }, [currentClient?.id_cliente]);

  const registerClient = async (
    data: Omit<ClienteCreate, 'password' | 'email'>,
    password: string,
    email: string,
    telefono?: string
  ) => {
    setIsLoadingAuth(true);
    try {
      const nuevo = await api.createCliente({
        ...data,
        password,
        email: email.trim(),
      });

      if (telefono && telefono.trim()) {
        try {
          await api.addClienteTelefono({ id_cliente: nuevo.id_cliente, nro_telefono: telefono.trim() });
        } catch (e) {
          console.warn('Error adding telefono:', e);
        }
      }

      const fullClient = await api.getCliente(nuevo.id_cliente);
      setCurrentClient(fullClient);
      localStorage.setItem('tucumax_logged_client_id', fullClient.id_cliente.toString());
      showToast(`¡Bienvenido a Tucumax, ${fullClient.nombre}! Cuenta creada con éxito.`, 'success');
      setIsAuthModalOpen(false);
    } catch (err: any) {
      showToast(err.message || 'Error al crear la cuenta', 'error');
      throw err;
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const logout = () => {
    setCurrentClient(null);
    localStorage.removeItem('tucumax_logged_client_id');
    setIsProfileModalOpen(false);
    showToast('Has cerrado sesión correctamente.', 'info');
  };

  const openAuthModal = (tab: 'login' | 'register' = 'login') => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const openProfileModal = () => {
    setIsProfileModalOpen(true);
  };

  const closeProfileModal = () => {
    setIsProfileModalOpen(false);
  };

  return (
    <ClientContext.Provider
      value={{
        currentClient,
        isLoadingAuth,
        isAuthModalOpen,
        authModalTab,
        openAuthModal,
        closeAuthModal,
        isProfileModalOpen,
        openProfileModal,
        closeProfileModal,
        refreshCurrentClient,
        loginWithEmail,
        registerClient,
        logout,
        wishlist,
        toggleWishlist,
        isWishlisted,
        toasts,
        showToast,
      }}
    >
      {children}
    </ClientContext.Provider>
  );
};

export const useClient = () => {
  const context = useContext(ClientContext);
  if (!context) {
    throw new Error('useClient must be used within a ClientProvider');
  }
  return context;
};
