// Загружаемые картинки «Грамот» отдаются с заголовками, которые запрещают
// браузеру выполнять их как HTML-страницу (п. 3 аудита безопасности).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const config = readFileSync(new URL("../nginx.conf", import.meta.url), "utf8");

const match = config.match(
  /location ~ \^\/static\/certificates\/\(backgrounds\|facsimiles\|images\)\/ \{([^}]*)\}/,
);
assert.ok(match, "nginx.conf: нет отдельного блока для загружаемых картинок «Грамот»");
const block = match[1];

assert.match(block, /proxy_pass\s+http:\/\/app:8000;/, "блок должен проксировать в backend");
assert.match(block, /add_header X-Content-Type-Options\s+"nosniff"\s+always;/);
assert.match(block, /add_header Content-Security-Policy\s+"sandbox"\s+always;/);
// add_header внутри location отменяет заголовки уровня server — они должны быть повторены
assert.match(block, /add_header X-Frame-Options\s+"SAMEORIGIN"\s+always;/);
assert.match(block, /add_header Referrer-Policy\s+"strict-origin-when-cross-origin"\s+always;/);

// Блок вложен в /static/ (иначе ^~ /static/ перехватит запрос раньше regex)
const staticStart = config.indexOf("location ^~ /static/ {");
const nestedAt = config.indexOf(match[0]);
const nextTopLevel = config.indexOf("\n    location", staticStart + 1);
assert.ok(staticStart >= 0 && nestedAt > staticStart && nestedAt < nextTopLevel, "блок должен быть внутри location ^~ /static/");

console.log("nginx upload headers tests passed");
