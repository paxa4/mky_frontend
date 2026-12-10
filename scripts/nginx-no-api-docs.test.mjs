// Документация API не публикуется через сайт (п. 9 аудита безопасности).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const config = readFileSync(new URL("../nginx.conf", import.meta.url), "utf8");
const locations = [...config.matchAll(/^\s*location\s+([^{]+)\{/gm)].map((match) => match[1].trim());

for (const location of locations) {
  assert.ok(!/docs|openapi|redoc/.test(location), `nginx.conf проксирует документацию API: location ${location}`);
}
assert.ok(locations.length > 0, "в nginx.conf не найдено ни одного location");

console.log("nginx api docs tests passed");
