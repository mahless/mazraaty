import React, { createContext, useContext, useEffect, useRef, useCallback, ReactNode } from 'react';

type EntryKind = 'modal' | 'tab';

interface BackEntry {
  id: number;
  kind: EntryKind;
  onBack: () => void;
}

interface BackNavigationContextValue {
  pushStep: (kind: EntryKind, onBack: () => void) => number;
  removeStep: (id: number) => void;
  resetTabSteps: () => void;
}

const BackNavigationContext = createContext<BackNavigationContextValue | null>(null);

export const BackNavigationProvider = ({ children }: { children: ReactNode }) => {
  const entriesRef = useRef<BackEntry[]>([]);
  const nextIdRef = useRef<number>(1);
  const ignorePopRef = useRef<number>(0);
  const handlingPopRef = useRef<boolean>(false);
  const pendingPopCountRef = useRef<number>(0);
  const flushTimerRef = useRef<number | null>(null);

  const flushPendingBack = useCallback(() => {
    if (flushTimerRef.current !== null) {
      window.clearTimeout(flushTimerRef.current);
      flushTimerRef.current = null;
    }
    const steps = pendingPopCountRef.current;
    if (steps <= 0) return;
    pendingPopCountRef.current = 0;
    ignorePopRef.current += 1;
    window.history.go(-steps);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const currentState = window.history.state || {};
    if (typeof currentState.__farmBackId !== 'number') {
      window.history.replaceState({ ...currentState, __farmBackId: 0 }, '');
    }

    const handlePopState = (event: PopStateEvent) => {
      if (ignorePopRef.current > 0) {
        ignorePopRef.current -= 1;
        return;
      }

      const targetId =
        event.state && typeof event.state.__farmBackId === 'number' ? event.state.__farmBackId : 0;

      const callbacks: (() => void)[] = [];
      while (
        entriesRef.current.length > 0 &&
        entriesRef.current[entriesRef.current.length - 1].id > targetId
      ) {
        const popped = entriesRef.current.pop()!;
        callbacks.push(popped.onBack);
      }

      if (callbacks.length > 0) {
        handlingPopRef.current = true;
        try {
          callbacks.forEach(cb => cb());
        } finally {
          handlingPopRef.current = false;
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (flushTimerRef.current !== null) {
        window.clearTimeout(flushTimerRef.current);
      }
    };
  }, []);

  const pushStep = useCallback((kind: EntryKind, onBack: () => void): number => {
    const id = nextIdRef.current++;
    entriesRef.current.push({ id, kind, onBack });

    if (typeof window !== 'undefined') {
      if (pendingPopCountRef.current > 0) {
        pendingPopCountRef.current -= 1;
        if (pendingPopCountRef.current === 0 && flushTimerRef.current !== null) {
          window.clearTimeout(flushTimerRef.current);
          flushTimerRef.current = null;
        }
        const currentState = window.history.state || {};
        window.history.replaceState({ ...currentState, __farmBackId: id }, '');
      } else {
        const currentState = window.history.state || {};
        window.history.pushState({ ...currentState, __farmBackId: id }, '');
      }
    }

    return id;
  }, []);

  const removeStep = useCallback(
    (id: number) => {
      const idx = entriesRef.current.findIndex(e => e.id === id);
      if (idx === -1) return;

      const isTop = idx === entriesRef.current.length - 1;
      entriesRef.current.splice(idx, 1);

      if (!handlingPopRef.current && isTop && typeof window !== 'undefined') {
        pendingPopCountRef.current += 1;
        if (flushTimerRef.current !== null) {
          window.clearTimeout(flushTimerRef.current);
        }
        flushTimerRef.current = window.setTimeout(flushPendingBack, 15);
      }
    },
    [flushPendingBack]
  );

  const resetTabSteps = useCallback(() => {
    const tabCount = entriesRef.current.filter(e => e.kind === 'tab').length;
    if (tabCount === 0) return;

    entriesRef.current = entriesRef.current.filter(e => e.kind !== 'tab');
    if (!handlingPopRef.current && typeof window !== 'undefined') {
      pendingPopCountRef.current += tabCount;
      if (flushTimerRef.current !== null) {
        window.clearTimeout(flushTimerRef.current);
      }
      flushTimerRef.current = window.setTimeout(flushPendingBack, 15);
    }
  }, [flushPendingBack]);

  return (
    <BackNavigationContext.Provider value={{ pushStep, removeStep, resetTabSteps }}>
      {children}
    </BackNavigationContext.Provider>
  );
};

export const useBackNavigation = () => {
  const ctx = useContext(BackNavigationContext);
  if (!ctx) {
    throw new Error('useBackNavigation must be used within BackNavigationProvider');
  }
  return ctx;
};

/**
 * Registers a hardware Back button handler while `isActive` is true.
 * Handles React StrictMode double-effects cleanly without desyncing browser history.
 */
export const useBackHandler = (isActive: boolean, onBack: () => void) => {
  const { pushStep, removeStep } = useBackNavigation();
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!isActive) return;
    const id = pushStep('modal', () => onBackRef.current());
    return () => removeStep(id);
  }, [isActive, pushStep, removeStep]);
};
