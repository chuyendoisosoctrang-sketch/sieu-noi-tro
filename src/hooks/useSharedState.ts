import { useCallback, useSyncExternalStore } from 'react';

const subscribe = (key: string) => (callback: () => void) => {
  if (typeof window === 'undefined') return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === key) callback();
  };
  const onLocal = (e: Event) => {
    const detail = (e as CustomEvent<{ key?: string }>)?.detail;
    if (!detail?.key || detail.key === key) callback();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener('snt-local-storage', onLocal);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('snt-local-storage', onLocal);
  };
};

export function useSharedState<T>(key: string, initialValue: T) {
  const rawValue = useSyncExternalStore(
    useCallback((cb: () => void) => subscribe(key)(cb), [key]),
    () => (typeof window === 'undefined' ? null : window.localStorage.getItem(key)),
    () => null
  );

  let state: T = initialValue;
  if (rawValue !== null) {
    try {
      state = JSON.parse(rawValue) as T;
    } catch {
      state = initialValue;
    }
  }

  const setValue = useCallback(
    (value: T | ((val: T) => T)) => {
      if (typeof window === 'undefined') return;
      let current = initialValue;
      try {
        const raw = window.localStorage.getItem(key);
        if (raw !== null) current = JSON.parse(raw) as T;
      } catch {
        current = initialValue;
      }
      const nextValue = value instanceof Function ? value(current) : value;
      window.localStorage.setItem(key, JSON.stringify(nextValue));
      window.dispatchEvent(new CustomEvent('snt-local-storage', { detail: { key } }));
    },
    [key, initialValue]
  );

  return [state, setValue] as const;
}
