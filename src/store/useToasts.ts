import { useCallback, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { ToastMessage } from '../types';

export function useToastState(): [ToastMessage[], Dispatch<SetStateAction<ToastMessage[]>>] {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  return [toasts, setToasts];
}

export function useToastActions(setToasts: Dispatch<SetStateAction<ToastMessage[]>>) {
  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  return { addToast, dismissToast };
}
