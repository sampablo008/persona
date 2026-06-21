"use client";

import { useCallback, useEffect, useState } from "react";
import { WA_ACCOUNT_STORAGE_KEY } from "@/lib/waConstants";
import type { WaAccount } from "@/schemas/wa";

export function useSelectedWaAccount(accounts: WaAccount[]) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem(WA_ACCOUNT_STORAGE_KEY);
    if (stored && accounts.some((a) => a.id === stored)) {
      setSelectedId(stored);
      return;
    }
    const connected = accounts.find((a) => a.session_status === "connected");
    const fallback = connected?.id ?? accounts[0]?.id ?? null;
    setSelectedId(fallback);
    if (fallback) localStorage.setItem(WA_ACCOUNT_STORAGE_KEY, fallback);
  }, [accounts]);

  const selectAccount = useCallback((id: string) => {
    setSelectedId(id);
    localStorage.setItem(WA_ACCOUNT_STORAGE_KEY, id);
  }, []);

  const selected = accounts.find((a) => a.id === selectedId) ?? null;

  return { selectedId, selected, selectAccount };
}
