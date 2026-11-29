/* oxlint-disable react/only-export-components -- provider and typed hook intentionally share one context module */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { seedData } from "../data/seed";
import {
  appReducer,
  LocalRepository,
  RepositoryError,
  type AppAction,
} from "../data/repository";
import type { AppData } from "../domain/types";

interface AppContextValue {
  data: AppData;
  loading: boolean;
  saving: boolean;
  error: string | null;
  notice: string | null;
  dispatch: (action: AppAction) => void;
  reset: () => Promise<void>;
  importData: (raw: string) => Promise<void>;
  exportData: () => Promise<string>;
  clearMessages: () => void;
  notify: (message: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const repository = useRef(
    new LocalRepository(
      typeof localStorage === "undefined" ? null : localStorage,
    ),
  );
  const [data, dispatchBase] = useReducer(appReducer, seedData);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const loaded = useRef(false);
  const saveSequence = useRef(0);

  useEffect(() => {
    let active = true;
    repository.current
      .load()
      .then((stored) => {
        if (!active) return;
        dispatchBase({ type: "hydrate", data: stored });
        loaded.current = true;
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(
          reason instanceof Error
            ? reason.message
            : "Data could not be loaded.",
        );
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    const sequence = ++saveSequence.current;
    setSaving(true);
    const timer = window.setTimeout(() => {
      repository.current
        .save(data)
        .catch((reason: unknown) => {
          setError(
            reason instanceof RepositoryError
              ? reason.message
              : "Changes could not be saved.",
          );
        })
        .finally(() => {
          if (sequence === saveSequence.current) setSaving(false);
        });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [data]);

  const dispatch = useCallback((action: AppAction) => {
    setError(null);
    dispatchBase(action);
  }, []);

  const reset = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const restored = await repository.current.reset();
      dispatchBase({ type: "replace", data: restored });
      setNotice("Demo data restored.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Reset failed.");
    } finally {
      setLoading(false);
    }
  }, []);

  const importData = useCallback(async (raw: string) => {
    setLoading(true);
    setError(null);
    try {
      const imported = await repository.current.import(raw);
      dispatchBase({ type: "replace", data: imported });
      setNotice("Backup imported successfully.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Import failed.");
      throw reason;
    } finally {
      setLoading(false);
    }
  }, []);

  const exportData = useCallback(() => repository.current.export(), []);
  const clearMessages = useCallback(() => {
    setError(null);
    setNotice(null);
  }, []);
  const notify = useCallback((message: string) => setNotice(message), []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const value = useMemo<AppContextValue>(
    () => ({
      data,
      loading,
      saving,
      error,
      notice,
      dispatch,
      reset,
      importData,
      exportData,
      clearMessages,
      notify,
    }),
    [
      data,
      loading,
      saving,
      error,
      notice,
      dispatch,
      reset,
      importData,
      exportData,
      clearMessages,
      notify,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
}
