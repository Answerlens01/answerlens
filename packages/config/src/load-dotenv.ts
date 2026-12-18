import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

import { config as loadDotenvFile } from "dotenv";

// Apps run with their own folder as cwd, but the single .env lives at the repo root.
export function loadDotenv(startDir: string = process.cwd()): string | null {
  let dir = resolve(startDir);
  for (;;) {
    const candidate = join(dir, ".env");
    if (existsSync(candidate)) {
      loadDotenvFile({ path: candidate, quiet: true });
      return candidate;
    }
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}
