import type { EventHandler, FusionBoardEventMap } from './types';

/**
 * Type-safe event emitter for FusionBoard.
 *
 * Known events (defined in FusionBoardEventMap) provide compile-time payload checking.
 * Arbitrary string events still work for custom/dynamic use cases.
 */
export class EventBus {
  private listeners = new Map<string, Set<EventHandler>>();

  /**
   * Subscribe to a typed event. Returns an unsubscribe function.
   * @example
   * const unsub = bus.on('view:saved', (view) => console.log(view.name));
   * unsub(); // stop listening
   */
  on<K extends keyof FusionBoardEventMap>(
    event: K,
    handler: EventHandler<FusionBoardEventMap[K]>,
  ): () => void;
  on<T = unknown>(event: string, handler: EventHandler<T>): () => void;
  on(event: string, handler: EventHandler): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(handler);
    return () => this.off(event, handler);
  }

  /**
   * Unsubscribe a handler from an event.
   */
  off<K extends keyof FusionBoardEventMap>(
    event: K,
    handler: EventHandler<FusionBoardEventMap[K]>,
  ): void;
  off<T = unknown>(event: string, handler: EventHandler<T>): void;
  off(event: string, handler: EventHandler): void {
    this.listeners.get(event)?.delete(handler);
  }

  /**
   * Emit a typed event to all registered listeners.
   * @example
   * bus.emit('theme:changed', newTheme);
   */
  emit<K extends keyof FusionBoardEventMap>(event: K, payload: FusionBoardEventMap[K]): void;
  emit<T = unknown>(event: string, payload?: T): void;
  emit(event: string, payload?: unknown): void {
    this.listeners.get(event)?.forEach((handler) => {
      handler(payload);
    });
  }

  /**
   * Remove all listeners, optionally scoped to a single event.
   */
  removeAllListeners(event?: string): void {
    if (event) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }

  /** Returns true if the event has at least one listener registered. */
  hasListeners(event: string): boolean {
    const set = this.listeners.get(event);
    return !!set && set.size > 0;
  }
}
