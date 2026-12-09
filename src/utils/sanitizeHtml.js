// Очистка HTML статей перед выводом через dangerouslySetInnerHTML (защита от XSS).
// Белый список совпадает с серверным (mky_backend/utils/html_sanitizer.py):
// остаётся форматирование редактора, удаляются скрипты, обработчики событий
// (onerror, onclick...), ссылки javascript:, iframe, атрибуты style и class.
import createDOMPurify from "dompurify";

export const ARTICLE_ALLOWED_TAGS = [
  "p", "br", "div", "span",
  "h1", "h2", "h3", "h4",
  "strong", "b", "em", "i", "u", "s",
  "ul", "ol", "li",
  "blockquote", "cite",
  "a",
  "figure", "img", "figcaption",
  "table", "thead", "tbody", "tr", "th", "td",
  "hr",
];

export const ARTICLE_ALLOWED_ATTR = ["href", "target", "title", "src", "alt", "colspan", "rowspan"];

// Разрешены http, https, mailto, tel и относительные адреса (/static/..., #якорь).
const SAFE_URI = /^(?:(?:https?|mailto|tel):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i;

export function createArticleSanitizer(win) {
  const purify = createDOMPurify(win);
  purify.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName === "A" && node.hasAttribute("target")) {
      node.setAttribute("rel", "noopener noreferrer");
    }
  });
  return (html) => purify.sanitize(String(html ?? ""), {
    ALLOWED_TAGS: ARTICLE_ALLOWED_TAGS,
    ALLOWED_ATTR: ARTICLE_ALLOWED_ATTR,
    ALLOWED_URI_REGEXP: SAFE_URI,
  });
}

const browserSanitizer = typeof window !== "undefined" ? createArticleSanitizer(window) : null;

export function sanitizeArticleHtml(html) {
  // Без браузера (например, в Node) чистить нечем — ничего не выводим.
  return browserSanitizer ? browserSanitizer(html) : "";
}
