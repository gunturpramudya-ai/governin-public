import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const verbose = process.argv.includes("--verbose");
const candidates = [
  path.join(rootDir, "org-profile.local.json"),
  path.join(rootDir, "src", "config", "org-profile.local.json"),
];
const outPath = path.join(rootDir, "src", "config", ".generated-profile.ts");
const found = candidates.find((p) => fs.existsSync(p));

let content = "";
if (found) {
  const parsed = JSON.parse(fs.readFileSync(found, "utf8"));
  parsed.isCustomLocalProfile = true;
  content = `// AUTO-GENERATED FROM ${path.basename(found)} — DO NOT COMMIT\nimport type { OrganizationProfileSpec } from "./org-profile.types";\nexport const ACTIVE_ORG_PROFILE = ${JSON.stringify(parsed, null, 2)} as unknown as OrganizationProfileSpec;\n`;
  if (verbose) console.log(`[Governin] Loaded LOCAL profile: ${parsed.profileId} (${parsed.orgShortName} • ${parsed.primaryCharterNumber})`);
} else {
  content = `// AUTO-GENERATED DEFAULT PUBLIC PROFILE — DO NOT COMMIT\nimport { DEFAULT_ORG_PROFILE } from "./org-profile.default";\nimport type { OrganizationProfileSpec } from "./org-profile.types";\nexport const ACTIVE_ORG_PROFILE: OrganizationProfileSpec = DEFAULT_ORG_PROFILE;\n`;
  if (verbose) console.log("[Governin] Using DEFAULT Public Sandbox Profile (PT Nusantara Digital Tbk)");
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
const prev = fs.existsSync(outPath) ? fs.readFileSync(outPath, "utf8") : "";
if (prev !== content) fs.writeFileSync(outPath, content, "utf8");
