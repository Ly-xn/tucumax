import React from 'react';
import { useClient } from '../context/ClientContext';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts } = useClient();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 sm:max-w-md z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => {
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-3 px-[16px] py-3 rounded-xl shadow-lg border transition-all transform duration-300 animate-slide-up ${
              isSuccess
                ? 'bg-[#ffffff] border-[#ebebeb] text-[#222222]'
                : isError
                ? 'bg-[#ffffff] border-[#ff385c]/30 text-[#222222]'
                : 'bg-[#ffffff] border-[#ebebeb] text-[#222222]'
            }`}
            style={{
              boxShadow: '0 8px 28px rgba(0,0,0,0.12)',
            }}
          >
            {isSuccess && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
            {isError && <AlertCircle className="w-5 h-5 text-[#ff385c] shrink-0" />}
            {!isSuccess && !isError && <Info className="w-5 h-5 text-[#222222] shrink-0" />}
            <span className="text-[14px] font-medium leading-tight">{toast.message}</span>
          </div>
        );
      })}
    </div>
  );
};
