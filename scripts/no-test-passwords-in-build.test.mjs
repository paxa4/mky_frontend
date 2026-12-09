// Собирает рабочую версию сайта во временную папку и проверяет,
// что в файлах, которые скачивает браузер, нет паролей тестовых аккаунтов.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { TEST_CREDENTIALS } from "../src/dev/testCredentials.js";

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = mkdtempSync(path.join(tmpdir(), "mky-build-check-"));

function listFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const fullPath = path.join(dir, name);
    return statSync(fullPath).isDirectory() ? listFiles(fullPath) : [fullPath];
  });
}

try {
  execFileSync(
    process.execPath,
    [path.join(projectDir, "node_modules/vite/bin/vite.js"), "build", "--outDir", outDir, "--emptyOutDir", "--logLevel", "error"],
    { cwd: projectDir, stdio: ["ignore", "ignore", "inherit"] },
  );

  const bundle = listFiles(outDir)
    .filter((file) => /\.(js|html|map)$/.test(file))
    .map((file) => readFileSync(file, "utf8"))
    .join("\n");

  assert.ok(bundle.length > 0, "сборка пустая");
  for (const { email, password } of TEST_CREDENTIALS) {
    assert.equal(bundle.includes(password), false, `пароль тестового аккаунта ${email} попал в сборку`);
  }
  console.log("ok: паролей тестовых аккаунтов в рабочей сборке нет");
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
