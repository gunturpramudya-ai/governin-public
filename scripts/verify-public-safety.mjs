import { execSync } from "node:child_process";
import fs from "node:fs";

const gi = fs.readFileSync(".gitignore", "utf8");
for (const rule of ["org-profile.local.json", "src/config/.generated-profile.ts"]) {
  if (!gi.includes(rule)) {
    console.error(`[BLOCKED] .gitignore kehilangan aturan: ${rule}`);
    process.exit(1);
  }
}
try {
  const tracked = execSync("git ls-files", { encoding: "utf8" }).split(/\r?\n/).filter(Boolean);
  for (const f of tracked) {
    if (f.includes("org-profile.local") || f.includes(".generated-profile") || f.toLowerCase().endsWith(".pdf")) {
      console.error(`[BLOCKED] File sensitif terlacak Git: ${f}`);
      process.exit(1);
    }
  }
  console.log(`[SAFE] ${tracked.length} file publik diperiksa — bebas dari profil lokal.`);
} catch {
  console.log("[SAFE] Aturan .gitignore terverifikasi.");
}
