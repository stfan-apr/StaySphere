/**
 * Client-Side Event-Driven Toast Bus (Observer Pattern)
 */
export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  type: ToastType;
}

type Listener = (toast: ToastItem) => void;

class ToastEventBus {
  private listeners = new Set<Listener>();

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(toast: Omit<ToastItem, 'id'>): void {
    const full: ToastItem = { ...toast, id: `${Date.now()}-${Math.random().toString(36).slice(2)}` };
    this.listeners.forEach((fn) => fn(full));
  }
}

export const toastBus = new ToastEventBus();

export const toast = {
  success: (title: string, description?: string) => toastBus.emit({ title, description, type: 'success' }),
  error: (title: string, description?: string) => toastBus.emit({ title, description, type: 'error' }),
  info: (title: string, description?: string) => toastBus.emit({ title, description, type: 'info' }),
  warning: (title: string, description?: string) => toastBus.emit({ title, description, type: 'warning' }),
};
