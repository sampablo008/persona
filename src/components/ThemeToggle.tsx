"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "@/components/icons";

/**
 * Toggles the `.dark` class on <html> and persists the choice.
 * Initial class is set pre-paint by the inline script in layout.tsx, so this
 * only mirrors and updates that state.
 */
export function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      /* ignore */
    }
    setIsDark(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={mounted && isDark ? "Switch to light mode" : "Switch to dark mode"}
      title="Toggle theme"
      className="flex h-9 w-9 items-center justify-center rounded-sm text-muted-fg transition hover:bg-surface-2 hover:text-foreground"
    >
      {mounted && isDark ? (
        <Sun className="h-5 w-5" />
      ) : (
        <Moon className="h-5 w-5" />
      )}
    </button>
  );
}
