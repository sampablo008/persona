# Token Migration Map (P0.3)

Replace raw Tailwind color utilities with semantic tokens defined in `src/app/globals.css`.
Tokens auto-switch in dark mode, so **DELETE the `dark:` color variant** when collapsing a light/dark pair.

## Hard rules
1. A pair like `border-zinc-200 dark:border-zinc-800` becomes a SINGLE `border-border` (drop the `dark:`).
2. A lone `dark:bg-zinc-900` with no light counterpart → just remove it (the token already handles dark).
3. Only color utilities change. Do NOT touch spacing, radius, layout, flex, sizing, `shadow-*`, opacity-on-non-color, or logic.
4. Keep `/NN` opacity suffixes when they make sense (e.g. `bg-black/50` scrim → `bg-black/50`, leave as is — scrims stay literal black).
5. After editing a file, it must still compile (valid Tailwind class names).

## Neutral mapping (zinc / slate / gray / neutral)
| From (light + its dark: pair) | To |
|---|---|
| `bg-zinc-50`, `bg-zinc-950` (page bg) | `bg-background` |
| `bg-white`, `bg-zinc-900` (card/panel/sticky surface) | `bg-surface` |
| `bg-white/95`, `dark:bg-zinc-950/95` (translucent bar) | `bg-surface/95` |
| `bg-zinc-100`, `bg-zinc-200`, `bg-zinc-800` (raised/active/hover chip) | `bg-surface-2` |
| `hover:bg-zinc-50`, `hover:bg-zinc-100`, `dark:hover:bg-zinc-900`, `dark:hover:bg-zinc-800` | `hover:bg-surface-2` |
| `text-zinc-900`, `text-zinc-50`, `text-zinc-800`, `text-zinc-100` (primary text) | `text-foreground` |
| `text-zinc-700`, `text-zinc-600`, `text-zinc-500`, `text-zinc-400`, `text-zinc-300` (+ dark pairs) | `text-muted-fg` |
| `border-zinc-200`, `border-zinc-100`, `border-zinc-400`, `border-zinc-600`, `border-zinc-800` (+ dark) | `border-border` |
| `border-zinc-300`, `border-zinc-700` (form input borders) | `border-input` |
| `divide-zinc-200` (+ dark) | `divide-border` |
| `placeholder-zinc-*` | `placeholder-muted-fg` |

## Primary (was black CTA + blue links)
| From | To |
|---|---|
| `bg-zinc-900 text-white` / `dark:bg-zinc-100 dark:text-zinc-900` (primary button) | `bg-primary text-on-primary hover:bg-primary-hover` |
| `text-blue-600`, `dark:text-blue-400` (links) | `text-primary` |
| `text-blue-800`, `dark:text-blue-300` | `text-primary` |
| `bg-blue-100`, `dark:bg-blue-950` (info chip) | `bg-primary/10 text-primary` |

## Accent (WhatsApp green — send button + own message bubble only)
| From | To |
|---|---|
| `bg-emerald-600`, `bg-emerald-500` (send btn, own bubble, success toast) | `bg-accent text-on-accent hover:bg-accent-hover` (toast: just `bg-accent text-on-accent`) |
| `text-emerald-100`, `text-emerald-200` (subtext INSIDE green bubble) | `text-on-accent/70` |

## Status colors (semantic backgrounds + foregrounds)
| From | To |
|---|---|
| success block: `bg-emerald-50`/`bg-emerald-100` + `text-emerald-700`/`-800` (+dark) | `bg-success-bg text-success-fg` |
| success text/border: `text-emerald-600`, `border-emerald-200` | `text-success`, `border-success/30` |
| warning block: `bg-amber-50`/`bg-amber-100` + `text-amber-800`/`-900`/`-950` (+dark `bg-amber-950`/`text-amber-200`) | `bg-warning-bg text-warning-fg` |
| warning accents: `text-amber-700`, `border-amber-200`/`-300` | `text-warning`, `border-warning/30` |
| `bg-amber-400` (dot/badge) | `bg-warning` |
| destructive block: `bg-red-50` + `text-red-700`/`-800`/`-900` (+dark `bg-red-950`/`text-red-300`) | `bg-destructive-bg text-destructive-fg` |
| destructive solid: `bg-red-600`, `bg-red-900` | `bg-destructive text-white` |
| destructive text/border: `text-red-600`, `text-red-500`, `border-red-200`, `dark:border-red-900` | `text-destructive`, `border-destructive/30` |

## Violet (persona accent + reply-target ring) — UNIFY onto primary, drop violet
| From | To |
|---|---|
| `ring-violet-400`, `dark:ring-violet-500` (reply target) | `ring-ring` |
| `bg-violet-600`, `bg-violet-500` (solid persona btn) | `bg-primary text-on-primary` |
| `bg-violet-50`, `bg-violet-50/50`, `bg-violet-100`, `dark:bg-violet-950/*` (persona panel bg) | `bg-primary/5` (or `bg-primary/10` for chips) |
| `text-violet-600`/`-700`/`-800`/`-900` (+ dark + `/80`) | `text-primary` |
| `border-violet-200`/`-300`/`-400`, `dark:border-violet-*` | `border-primary/30` |

## Scrims / overlays — leave literal
- `bg-black/50` modal scrim → keep `bg-black/50`.

## Untouched
- `text-white` that sits on a colored solid button you converted to `bg-accent`/`bg-primary`/`bg-destructive`: change to `text-on-accent`/`text-on-primary`/`text-white` respectively (use the matching on-* token; `text-white` is fine for destructive).
