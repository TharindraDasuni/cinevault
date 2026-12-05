"use client";

import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import AddMemoryModal from "@/components/AddMemoryModal";
import PlanToWatchModal from "@/components/PlanToWatchModal";
import Toast from "@/components/Toast";

type Mode = "memory" | "plan";

interface DialogsValue {
  openAddMemory: (query?: string) => void;
  openPlanToWatch: (query?: string) => void;
}

const DialogsContext = createContext<DialogsValue | null>(null);

function DeepLinkOpener({ onOpen }: { onOpen: (mode: Mode) => void }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const target = params.get("new");

  useEffect(() => {
    if (pathname === "/login") {
      return;
    }
    if (target === "memory" || target === "plan") {
      onOpen(target);
      router.replace(pathname);
    }
  }, [target, onOpen, router, pathname]);

  return null;
}

export function EntryDialogsProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const open = useCallback((next: Mode, initial = "") => {
    setQuery(initial);
    setMode(next);
  }, []);

  const close = useCallback(() => setMode(null), []);

  const handleSaved = useCallback((message: string) => {
    setMode(null);
    setToast(message);
  }, []);

  const value = useMemo<DialogsValue>(
    () => ({
      openAddMemory: (initial) => open("memory", initial),
      openPlanToWatch: (initial) => open("plan", initial),
    }),
    [open],
  );

  return (
    <DialogsContext.Provider value={value}>
      {children}
      <AddMemoryModal
        open={mode === "memory"}
        initialQuery={query}
        onClose={close}
        onSaved={handleSaved}
      />
      <PlanToWatchModal
        open={mode === "plan"}
        initialQuery={query}
        onClose={close}
        onSaved={handleSaved}
      />
      <Toast message={toast} />
      <Suspense fallback={null}>
        <DeepLinkOpener onOpen={open} />
      </Suspense>
    </DialogsContext.Provider>
  );
}

export function useEntryDialogs(): DialogsValue {
  const context = useContext(DialogsContext);

  if (!context) {
    throw new Error("useEntryDialogs must be used inside EntryDialogsProvider");
  }

  return context;
}
