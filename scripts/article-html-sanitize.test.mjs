// XSS через HTML в статьях: браузер чистит HTML перед выводом (п. 4 аудита безопасности).
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";

import { createArticleSanitizer } from "../src/utils/sanitizeHtml.js";

const { window } = new JSDOM("");
const sanitize = createArticleSanitizer(window);

const xss = sanitize(
  '<p>Текст</p>'
  + '<img src="x" onerror="alert(1)">'
  + "<script>alert(2)</script>"
  + '<p><a href="javascript:alert(3)">ссылка</a></p>'
  + '<iframe src="https://evil.example"></iframe>'
  + '<svg onload="alert(5)"></svg>'
  + '<p onclick="alert(4)" style="color:red" class="x">абзац</p>',
);
for (const marker of ["onerror", "onclick", "onload", "<script", "alert(2)", "javascript:", "<iframe", "<svg", "style=", "class="]) {
  assert.equal(xss.includes(marker), false, `${marker} остался: ${xss}`);
}
assert.ok(xss.includes("<p>Текст</p>"));
assert.ok(xss.includes("<p>абзац</p>"));
assert.ok(xss.includes('<img src="x">'));

// Форматирование редактора сохраняется без изменений
const formatted = "<h2>Заголовок</h2><h3>Подзаголовок</h3>"
  + "<p><strong>Жирный</strong> <b>b</b> <em>курсив</em> <i>i</i> <u>подчёркнутый</u><br>строка</p>"
  + "<ul><li>один</li></ul><ol><li>два</li></ol>"
  + "<blockquote>Цитата<cite>Автор</cite></blockquote>"
  + '<figure><img src="/static/articles/covers/a.jpg" alt="фото"><figcaption>Подпись</figcaption></figure>'
  + "<table><tbody><tr><td>Ячейка</td></tr></tbody></table><hr>";
assert.equal(sanitize(formatted), formatted);

// Безопасные ссылки остаются, ссылкам в новой вкладке добавляется rel
const links = sanitize(
  '<a href="https://mc.eduirk.ru/" target="_blank">сайт</a><a href="/article/news-1">статья</a><a href="mailto:info@example.test">почта</a><a href="data:text/html,x">data</a>',
);
assert.ok(links.includes('href="https://mc.eduirk.ru/"'));
assert.ok(links.includes('rel="noopener noreferrer"'));
assert.ok(links.includes('href="/article/news-1"'));
assert.ok(links.includes('href="mailto:info@example.test"'));
assert.equal(links.includes("data:text/html"), false);

assert.equal(sanitize(null), "");
assert.equal(sanitize(undefined), "");

// Каждый вывод HTML через dangerouslySetInnerHTML в src/ проходит через sanitizeArticleHtml
const srcDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");
const listFiles = (dir) => readdirSync(dir).flatMap((name) => {
  const full = path.join(dir, name);
  return statSync(full).isDirectory() ? listFiles(full) : [full];
});
const unsafe = [];
for (const file of listFiles(srcDir).filter((f) => /\.(jsx?|tsx?)$/.test(f))) {
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, index) => {
    if (line.includes("dangerouslySetInnerHTML={{") && !line.includes("__html: sanitizeArticleHtml(")) {
      unsafe.push(`${path.relative(srcDir, file)}:${index + 1}`);
    }
  });
}
assert.deepEqual(unsafe, [], `HTML выводится без очистки: ${unsafe.join(", ")}`);

// Вставка из буфера в редакторе статей чистит HTML и экранирует обычный текст
const articlesModule = readFileSync(path.join(srcDir, "features/admin/ArticlesModule.jsx"), "utf8");
assert.ok(articlesModule.includes("insertHtml(sanitizeArticleHtml(html))"), "вставка HTML из буфера должна проходить через очистку");
assert.ok(!articlesModule.includes('insertHtml(html || text.replace(/\\n/g, "<br>"))'), "старая вставка без очистки должна быть удалена");

console.log("article html sanitize tests passed");
