"use client";

import { useSyncExternalStore } from "react";

const KEY = "adwright:sidebar-collapsed";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSidebarCollapsed() {
  const collapsed = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(KEY) === "1",
    () => false,
  );
  const setCollapsed = (value: boolean) => {
    localStorage.setItem(KEY, value ? "1" : "0");
    listeners.forEach((l) => l());
  };
  return [collapsed, setCollapsed] as const;
}
