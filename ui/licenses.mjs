// Arayüz derlemesine giren npm paketlerinin (package-lock'ta dev olmayanlar) lisans metinlerini tek dosyaya
// yazar. Dosya ui_dist'te durur: wheel, sdist ve .mcpb ile gider; masaüstü paketinin listesine de eklenir
// (scripts/build_licenses.py). Lisans dosyası bulunmayan paket derlemeyi durdurur.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const RULE = "=".repeat(80);

export function writeLicenses(uiDir, outFile) {
  const { packages } = JSON.parse(readFileSync(join(uiDir, "package-lock.json"), "utf8"));
  const parts = ["Arayüzde kullanılan üçüncü taraf JavaScript paketleri / Third-party JavaScript packages\n"];
  for (const [path, pkg] of Object.entries(packages).sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (!path || pkg.dev) continue;
    const dir = join(uiDir, path);
    const files = readdirSync(dir).filter((f) => /^(licen[cs]e|notice|copying)/i.test(f)).sort();
    const name = path.split("node_modules/").at(-1);
    if (!files.length) throw new Error(`${name}: lisans dosyası yok`);
    const texts = files.map((f) => readFileSync(join(dir, f), "utf8").replace(/\r\n/g, "\n").trim());
    parts.push(`${RULE}\n${name} ${pkg.version} (${pkg.license})\n${RULE}\n\n${texts.join("\n\n")}\n`);
  }
  writeFileSync(outFile, parts.join("\n"));
}
