import { createContext, useCallback, useContext, useState } from "react";
import { Check, X } from "lucide-react";

const Ctx = createContext(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);

  const push = useCallback((message, type = "ok") => {
    const id = Date.now() + Math.random();
    setItems((s) => [...s, { id, message, type }]);
    setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), 3500);
  }, []);

  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            {t.type === "error" ? <X size={18} aria-hidden="true" /> : <Check size={18} aria-hidden="true" />}
            {t.message}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}