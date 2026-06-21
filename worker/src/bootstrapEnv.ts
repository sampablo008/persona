import { config } from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

// Root .env first, then worker/.env overrides (dotenv does not override existing keys).
config({ path: resolve(here, "../../.env") });
config({ path: resolve(here, "../.env") });
