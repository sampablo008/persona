"use client";

import { useCallback, useEffect, useState } from "react";
import type { Profile } from "@/schemas/profile";

export function useViewerProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/profile");
      if (!res.ok) {
        setProfile(null);
        return;
      }
      const data = (await res.json()) as Profile;
      setProfile(data);
    } catch {
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return {
    profile,
    loading,
    isAdmin: profile?.role === "admin",
    refetch,
  };
}
