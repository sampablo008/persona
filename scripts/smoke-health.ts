/**
 * Smoke-test health endpoints. Usage:
 *   pnpm smoke:health
 *   pnpm smoke:health -- https://your-app.vercel.app
 */

const base = (process.argv[2] ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);

type Check = { name: string; path: string; optional?: boolean };

const checks: Check[] = [
  { name: "Redis", path: "/api/health" },
  { name: "Supabase", path: "/api/health/supabase", optional: true },
  { name: "WA worker", path: "/api/health/wa-worker", optional: true },
];

async function run() {
  let failed = 0;

  for (const check of checks) {
    const url = `${base}${check.path}`;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
      const body = (await res.json()) as { ok?: boolean; configured?: boolean; error?: string };

      if (!res.ok || body.ok === false) {
        if (check.optional && (body.configured === false || res.status === 503)) {
          console.log(`○ ${check.name} — skipped (${body.error ?? "not configured"})`);
          continue;
        }
        console.error(`✗ ${check.name} — ${res.status} ${body.error ?? JSON.stringify(body)}`);
        failed += 1;
        continue;
      }
      console.log(`✓ ${check.name}`);
    } catch (err) {
      if (check.optional) {
        console.log(`○ ${check.name} — skipped (${err instanceof Error ? err.message : "error"})`);
        continue;
      }
      console.error(`✗ ${check.name} — ${err instanceof Error ? err.message : "error"}`);
      failed += 1;
    }
  }

  if (failed > 0) {
    process.exit(1);
  }
  console.log("\nAll required checks passed.");
}

void run();
