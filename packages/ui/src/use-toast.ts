import * as React from 'react';
import { create } from 'zustand';

import type { ToastActionElement, ToastProps } from './components/ui/toast';

const TOAST_LIMIT = 5;
const TOAST_REMOVE_DELAY = 1000000;

export type ToasterToast = ToastProps & {
  id: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: ToastActionElement;
};

type ToastState = {
  toasts: ToasterToast[];
  toast: (toast: Omit<ToasterToast, 'id'>) => void;
  dismiss: (toastId?: string) => void;
};

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  toast: toast => {
    const { toasts } = get();
    const newToast = { ...toast, id: crypto.randomUUID() };

    set({
      toasts: [newToast, ...toasts].slice(0, TOAST_LIMIT),
    });

    setTimeout(() => {
      set(state => ({
        toasts: state.toasts.filter(t => t.id !== newToast.id),
      }));
    }, TOAST_REMOVE_DELAY);
  },
  dismiss: toastId => {
    set(state => ({
      toasts: toastId ? state.toasts.filter(t => t.id !== toastId) : [],
    }));
  },
}));

/**
 * @deprecated The useToast hook is deprecated.
 * Use the `useToastStore` hook with a selector instead for better performance.
 * Example: `const toast = useToastStore(state => state.toast);`
 */
export const useToast = () => {
  return useToastStore(state => ({
    toast: state.toast,
    dismiss: state.dismiss,
    toasts: state.toasts,
  }));
};
