import React, { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const ToastContext = createContext(() => {});

const STYLES = {
  success: { icon: 'fa-circle-check', bar: 'bg-vert' },
  error: { icon: 'fa-circle-exclamation', bar: 'bg-red-500' },
  info: { icon: 'fa-bell', bar: 'bg-navy' },
};

// Remplace les alert() du navigateur par des messages discrets en bas à droite
export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  // action = { label, onClick } : bouton dans l'alerte (ex. « Voir les offres »). Deux messages identiques rapprochés ne s'affichent qu'une fois.
  const push = useCallback((message, type = 'success', action = null) => {
    const id = Date.now() + Math.random();
    setToasts((t) => {
      if (t.some((x) => x.message === message && Date.now() - x.at < 1500)) return t;
      setTimeout(() => setToasts((l) => l.filter((x) => x.id !== id)), action ? 8000 : 4200);
      return [...t, { id, message, type, action, at: Date.now() }];
    });
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="fixed bottom-4 right-4 z-[200] flex flex-col gap-2 w-[min(92vw,360px)] pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, x: 60, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 60 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              className="pointer-events-auto relative flex items-start gap-3 bg-white rounded-xl shadow-elevated pl-5 pr-4 py-3.5 overflow-hidden"
            >
              <span className={`absolute left-0 top-0 bottom-0 w-1.5 ${STYLES[t.type].bar}`}></span>
              <i className={`fa-solid ${STYLES[t.type].icon} mt-0.5 ${t.type === 'error' ? 'text-red-500' : t.type === 'info' ? 'text-navy' : 'text-vert'}`}></i>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-navy">{t.message}</p>
                {t.action && (
                  <button
                    onClick={() => { t.action.onClick(); setToasts((l) => l.filter((x) => x.id !== t.id)); }}
                    className="mt-2 text-xs font-bold px-3 py-1.5 rounded-full bg-bordeaux text-white hover:bg-navy transition-colors"
                  >
                    {t.action.label} <i className="fa-solid fa-arrow-right ml-1"></i>
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
