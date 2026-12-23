import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

const repositoryDirectory = fileURLToPath(new URL(".", import.meta.url));
const outputDirectory = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");
const screenshotsDirectory = join(repositoryDirectory, "screenshots");

if (!existsSync(screenshotsDirectory)) {
  throw new Error("screenshots/ is missing; capture the game's real browser screenshots before building the hand-in.");
}

mkdirSync(outputDirectory, { recursive: true });
cpSync(join(repositoryDirectory, "game"), join(outputDirectory, "game"), { recursive: true });
cpSync(screenshotsDirectory, join(outputDirectory, "screenshots"), { recursive: true });

const dossierCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const dossier = buildDossier(outputDirectory, dossierCaps);
writeFileSync(join(outputDirectory, "dossier.json"), dossier, "utf8");
console.log(`Built ${join(outputDirectory, "dossier.json")}.`);
