import { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className="pointer-events-auto flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 shadow-elevated text-sm text-[#111827]"
          >
            {t.type === 'success' && <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" />}
            {t.type === 'error' && <AlertCircle className="h-4 w-4 text-[#DC2626] shrink-0" />}
            {t.type === 'info' && <Info className="h-4 w-4 text-[#2563EB] shrink-0" />}
            <span className="flex-1 font-medium">{t.message}</span>
            <button onClick={() => removeToast(t.id)} className="text-[#64748B] hover:text-[#111827]" aria-label="Close notification">
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
