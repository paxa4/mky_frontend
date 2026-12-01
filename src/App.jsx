import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { DOMU_ARTICLE_SECTIONS, DOMU_LEGACY_REDIRECTS, DOMU_SECTIONS } from "./pages/domUchitelya/domuSections.js";
import { HUB_HOME_PAGE_ROUTES } from "./pages/hubs/hubHomeConfig.js";
import { getMethodikaArticleBackPath } from "./pages/hubs/hubUtils.js";
import { SECTION_PAGE_ROUTES } from "./pages/sections/sectionStructure.js";
import { apiMe, AUTH_SESSION_EXPIRED_EVENT } from "./api.js";
import { API_BASE } from "./constants/index.js";
import {
  ARCHIV_ROUTES,
  DEYATELNOST_ROUTES,
  KONKURSY_ROUTES,
  METHODIKA_STATIC_PAGES,
  NOKO_ROUTES,
  methodikaSubjectSlug,
  resolveArticleLocation,
  resolveArticleSectionLabel,
} from "./features/admin/articleTaxonomy.js";
import { htmlToPlainText } from "./features/admin/articleEditorContent.js";
import { canAccessAdmin, canAccessDomuAdmin, canAccessTpmpkAdmin, clearStoredUser, getStoredUser, storeUser } from "./auth.js";

function lazyNamed(loader, exportName) {
  return lazy(() => loader().then((module) => ({ default: module[exportName] })));
}

const HomePage = lazy(() => import("./pages/HomePage.jsx"));
const AuthPage = lazy(() => import("./pages/AuthPage.jsx"));
const VerifyEmailPage = lazy(() => import("./pages/VerifyEmailPage.jsx"));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage.jsx"));
const AdminPage = lazy(() => import("./pages/AdminPage.jsx"));
const ArticlePage = lazy(() => import("./pages/ArticlePage.jsx"));
const SearchPage = lazy(() => import("./pages/SearchPage.jsx"));
const AuthorArticlesPage = lazy(() => import("./pages/AuthorArticlesPage.jsx"));
const ProfilePage = lazy(() => import("./pages/ProfilePage.jsx"));
const PracticesPage = lazy(() => import("./pages/practices/PracticesPage.jsx"));
const PracticeDetailPage = lazyNamed(() => import("./pages/practices/PracticesPage.jsx"), "PracticeDetailPage");
const PracticeSubmitPage = lazyNamed(() => import("./pages/practices/PracticesPage.jsx"), "PracticeSubmitPage");
const SafetyPage = lazy(() => import("./pages/SafetyPage.jsx"));
const Smart404 = lazy(() => import("./pages/Smart404.jsx"));
const TpmpkZapisPage = lazy(() => import("./pages/TpmpkZapisPage.jsx"));
const TpmpkAdmin = lazy(() => import("./pages/admin/tpmpk/TpmpkAdmin.jsx"));
const DomUchitelyaAdmin = lazy(() => import("./pages/admin/domUchitelya/DomUchitelyaAdmin.jsx"));
const SvedeniyaPage = lazy(() => import("./pages/SvedeniyaPage.jsx"));
const BlankiPage = lazy(() => import("./pages/tpmpk/BlankiPage.jsx"));
const DlyaPedagogovPage = lazy(() => import("./pages/tpmpk/DlyaPedagogovPage.jsx"));
const DlyaRoditeleyPage = lazy(() => import("./pages/tpmpk/DlyaRoditeleyPage.jsx"));
const DokumentyPage = lazy(() => import("./pages/tpmpk/DokumentyPage.jsx"));
const FaqPage = lazy(() => import("./pages/tpmpk/FaqPage.jsx"));
const GrafikPage = lazy(() => import("./pages/tpmpk/GrafikPage.jsx"));
const KontaktyPage = lazy(() => import("./pages/tpmpk/KontaktyPage.jsx"));
const NpaPage = lazy(() => import("./pages/tpmpk/NpaPage.jsx"));
const SostavPage = lazy(() => import("./pages/tpmpk/SostavPage.jsx"));
const ChatBot = lazy(() => import("./components/ChatBot.jsx"));

const loadDomUchitelyaPages = () => import("./pages/domUchitelya/DomUchitelyaPages.jsx");
const CommonNewsPage = lazyNamed(loadDomUchitelyaPages, "CommonNewsPage");
const DomUchitelyaNewsPage = lazyNamed(loadDomUchitelyaPages, "DomUchitelyaNewsPage");
const DomUchitelyaStaticPage = lazyNamed(loadDomUchitelyaPages, "DomUchitelyaStaticPage");
const DomUchitelyaArticleSectionPage = lazyNamed(loadDomUchitelyaPages, "DomUchitelyaArticleSectionPage");

const loadHubPages = () => import("./pages/hubs/HubPages.jsx");
const ArchivHomePage = lazyNamed(loadHubPages, "ArchivHomePage");
const ArchivSectionPage = lazyNamed(loadHubPages, "ArchivSectionPage");
const DeyatelnostSectionPage = lazyNamed(loadHubPages, "DeyatelnostSectionPage");
const HubHomeRoutePage = lazyNamed(loadHubPages, "HubHomeRoutePage");
const KonkursySectionPage = lazyNamed(loadHubPages, "KonkursySectionPage");
const MethodikaHomePage = lazyNamed(loadHubPages, "MethodikaHomePage");
const MethodikaStaticPage = lazyNamed(loadHubPages, "MethodikaStaticPage");
const MethodikaSubjectPage = lazyNamed(loadHubPages, "MethodikaSubjectPage");
const NokoHomePage = lazyNamed(loadHubPages, "NokoHomePage");
const NokoSectionPage = lazyNamed(loadHubPages, "NokoSectionPage");

const SectionRoutePage = lazyNamed(
  () => import("./pages/sections/SectionPages.jsx"),
  "SectionRoutePage",
);

function ScrollToTop() {
  const { pathname } = useLocation();
  const previousPathRef = useRef(pathname);

  useEffect(() => {
    const previousPath = previousPathRef.current;
    previousPathRef.current = pathname;

    if (previousPath.startsWith("/sveden") && pathname.startsWith("/sveden")) {
      return;
    }

    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function RouteFallback() {
  return (
    <div
      role="status"
      style={{
        minHeight: "40vh",
        display: "grid",
        placeItems: "center",
        color: "#1F5073",
        fontWeight: 800,
      }}
    >
      Загрузка...
    </div>
  );
}

function DeferredChatBot({ disabled }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (disabled) {
      setReady(false);
      return undefined;
    }

    if (typeof window === "undefined") {
      setReady(true);
      return undefined;
    }

    const load = () => setReady(true);
    if ("requestIdleCallback" in window) {
      const idleId = window.requestIdleCallback(load, { timeout: 3000 });
      return () => window.cancelIdleCallback(idleId);
    }

    const timerId = window.setTimeout(load, 1200);
    return () => window.clearTimeout(timerId);
  }, [disabled]);

  if (disabled || !ready) return null;

  return (
    <Suspense fallback={null}>
      <ChatBot />
    </Suspense>
  );
}

const PUBLIC_CATEGORY_STYLE = { categoryColor: "#1F5073", categoryBg: "rgba(31,80,115,0.08)" };
const CATEGORY_STYLE = {
  "Мероприятия": PUBLIC_CATEGORY_STYLE,
  "Курсы": PUBLIC_CATEGORY_STYLE,
  "Достижения": PUBLIC_CATEGORY_STYLE,
  "Новости": PUBLIC_CATEGORY_STYLE,
  "Проекты": PUBLIC_CATEGORY_STYLE,
  "Семинары": PUBLIC_CATEGORY_STYLE,
  "События": PUBLIC_CATEGORY_STYLE,
};

CATEGORY_STYLE["Новости"] = CATEGORY_STYLE["Новости"] || PUBLIC_CATEGORY_STYLE;
CATEGORY_STYLE["Дом учителя"] = PUBLIC_CATEGORY_STYLE;
CATEGORY_STYLE["Методическое пространство"] = PUBLIC_CATEGORY_STYLE;
CATEGORY_STYLE["НОКО"] = PUBLIC_CATEGORY_STYLE;
CATEGORY_STYLE["Олимпиады и конкурсы"] = PUBLIC_CATEGORY_STYLE;
CATEGORY_STYLE["Деятельность"] = PUBLIC_CATEGORY_STYLE;
CATEGORY_STYLE["Архив"] = PUBLIC_CATEGORY_STYLE;

const DEFAULT_CATEGORIES = [
  { id: 1, name: "Мероприятия" },
  { id: 2, name: "Курсы" },
  { id: 3, name: "Достижения" },
  { id: 4, name: "Новости" },
  { id: 5, name: "Проекты" },
  { id: 6, name: "Семинары" },
];

const ARTICLES_STORAGE_KEY = "mky_articles";
const LEGACY_ARTICLE_STORAGE_KEYS = [
  ARTICLES_STORAGE_KEY,
  "mky_news",
  "mky_admin_articles",
  "mky_admin_news",
  "admin_articles",
  "admin_news",
  "articles",
  "news",
  "mky_events",
  "mky_calendar_events",
  "mky_admin_events",
  "admin_events",
  "events",
  "calendar_events",
];
const LEGACY_DEMO_ARTICLE_SLUGS = new Set([
  "gorodskoy-semeynyy-universitet",
  "kursy-pk-shkolnyy-teatr",
  "otkrytaya-vstrecha-v-dome-uchitelya",
]);

function normalizePublicRoute(path) {
  if (!path) return "";
  const cleanPath = String(path).split("#")[0].split("?")[0] || "/";
  return cleanPath === "/" ? "/" : cleanPath.endsWith("/") ? cleanPath : `${cleanPath}/`;
}

const SECTION_DETAIL_ROUTES = SECTION_PAGE_ROUTES.filter(({ path, node }) => (
  node.level >= 2
  && !normalizePublicRoute(path).startsWith("/tpmpk/")
  && normalizePublicRoute(path) !== "/konkursy/dlya-detey/"
));

const SECTION_DETAIL_ROUTE_PATHS = new Set(
  SECTION_DETAIL_ROUTES.map(({ path }) => normalizePublicRoute(path)),
);

const LEGACY_NOKO_SECTION_ROUTES = NOKO_ROUTES.filter((section) => (
  !SECTION_DETAIL_ROUTE_PATHS.has(normalizePublicRoute(section.path))
));

const LEGACY_METHODIKA_REDIRECTS = METHODIKA_STATIC_PAGES.map((page) => ({
  path: page.path,
  to: "/metodicheskoe-prostranstvo/metodicheskie-materialy/",
}));

const LEGACY_PREDMETNYE_REDIRECTS = {
  "/predmetnye-oblasti/metodicheskie-materialy/": "/metodicheskoe-prostranstvo/metodicheskie-materialy/",
};

function simpleSlug(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-zа-яё0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "");
}

function getAuthorLabel(item) {
  const fio = [
    item.last_name || item.lastName,
    item.first_name || item.firstName,
    item.middle_name || item.middleName,
  ].filter(Boolean).join(" ");
  return item.author_full_name || item.full_name || item.fullName || fio || item.author_name || item.author || (item.author_id ? `Автор #${item.author_id}` : "Редакция ИМЦРО");
}

function getAuthorKey(item) {
  if (item.author_key) return item.author_key;
  if (item.author_id) return `id-${item.author_id}`;
  return `name-${simpleSlug(getAuthorLabel(item) || "author")}`;
}

function stripMkyPrefix(path) {
  return typeof path === "string" ? path.replace(new RegExp("^/" + "mky" + "(?=/)"), "") : path;
}

function normalizePublicAssetUrl(path) {
  if (typeof path !== "string" || !path.trim()) return path;
  const value = stripMkyPrefix(path.trim());
  if (/^(https?:|blob:|data:)/i.test(value)) return value;
  const normalizedPath = value.startsWith("/") ? value : `/${value}`;
  return `${API_BASE}${normalizedPath}`;
}

function isLegacyDemoArticle(article) {
  const slug = String(article?.slug || article?.id || "").trim();
  return LEGACY_DEMO_ARTICLE_SLUGS.has(slug);
}

function removeLegacyDemoArticles(items) {
  return Array.isArray(items) ? items.filter((article) => !isLegacyDemoArticle(article)) : [];
}

function clearLegacyArticleStorage() {
  try {
    for (const key of LEGACY_ARTICLE_STORAGE_KEYS) {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Storage can be unavailable in private mode.
  }
}

function getStoredArticles() {
  clearLegacyArticleStorage();
  return [];
}

function persistArticles() {
  clearLegacyArticleStorage();
}

function getNewsSortValue(item) {
  const raw = item.dateSortValue || item.updatedAt || item.createdAt || item.date || "";
  const parsed = Date.parse(raw);
  if (!Number.isNaN(parsed)) return parsed;
  return Number(item.articleId || item.id || 0);
}

function sortNewsByDateDesc(items) {
  return [...items].sort((left, right) => {
    if (Boolean(left.is_pinned) !== Boolean(right.is_pinned)) return left.is_pinned ? -1 : 1;
    return getNewsSortValue(right) - getNewsSortValue(left);
  });
}

function articleToNewsItem(article) {
  const catObj = DEFAULT_CATEGORIES.find((category) => article.categories?.includes(category.id));
  const catName = resolveArticleSectionLabel(article) || catObj?.name || "Новости";
  const style = CATEGORY_STYLE[catName] ?? CATEGORY_STYLE["Новости"];
  const location = resolveArticleLocation(article);
  const heroBlock = article.blocks?.find((block) => block.type === "hero");
  const paraBlock = article.blocks?.find((block) => block.type === "paragraph");
  const excerpt = article.lead || heroBlock?.data?.intro || article.excerpt || paraBlock?.data?.text || htmlToPlainText(article.body || "") || "";
  const image = stripMkyPrefix(article.cover_image_url || article.image);

  return {
    id: article.slug || `admin-${article.id}`,
    articleId: article.id,
    slug: article.slug,
    date: article.updatedAt || article.createdAt || "",
    dateSortValue: article.publishedAt || article.published_at || article.updatedAt || article.createdAt || "",
    category: catName,
    categoryColor: style.categoryColor,
    categoryBg: style.categoryBg,
    title: article.title,
    excerpt: String(excerpt).slice(0, 220),
    image: stripMkyPrefix(image),
    is_pinned: Boolean(article.is_pinned),
    body: article.body || "",
    lead: article.lead || article.excerpt || "",
    cover_image_url: stripMkyPrefix(article.cover_image_url || image),
    blocks: article.blocks || [],
    sections: article.sections || [],
    attachments: Array.isArray(article.attachments)
      ? article.attachments.map((file) => ({
          ...file,
          url: normalizePublicAssetUrl(file?.url),
        }))
      : [],
    author: getAuthorLabel(article),
    author_id: article.author_id || null,
    author_name: article.author_name || article.author_full_name || article.full_name || article.fullName || "",
    author_full_name: article.author_full_name || article.full_name || article.fullName || "",
    author_first_name: article.author_first_name || article.first_name || article.firstName || "",
    author_last_name: article.author_last_name || article.last_name || article.lastName || "",
    author_middle_name: article.author_middle_name || article.middle_name || article.middleName || "",
    author_key: article.author_key || "",
    authorKey: getAuthorKey(article),
    parentLabel: location.parentLabel,
    parentPath: location.parentPath,
    sectionLabel: location.sectionLabel,
    sectionPath: location.sectionPath,
    publishing_scope: article.publishing_scope || "imcro_only",
    duplicate_to_main: Boolean(article.duplicate_to_main),
    duplicate_to_events: Boolean(article.duplicate_to_events),
    methodika_subject: article.methodika_subject || "",
    dom_uchitelya_section: article.dom_uchitelya_section || "",
    noko_section: article.noko_section || "",
    hub_kind: article.hub_kind || "",
    hub_path: article.hub_path || "",
    _isAdmin: true,
  };
}

function apiArticleToNewsItem(article) {
  return articleToNewsItem({
    ...article,
    id: article.id,
    createdAt: article.created_at,
    updatedAt: article.published_at || article.updated_at || article.created_at,
    publishedAt: article.published_at,
    author: article.author_full_name || article.full_name || article.author_name || "",
    author_name: article.author_name || article.author_full_name || article.full_name || "",
    author_full_name: article.author_full_name || article.author_name || "",
    full_name: article.author_full_name || article.full_name || article.author_name || "",
    first_name: article.author_first_name || "",
    last_name: article.author_last_name || "",
    middle_name: article.author_middle_name || "",
    author_key: article.author_key || "",
    author_id: article.author_id || null,
  });
}

// Охранники маршрутов объявлены вне AppRoutes: если объявить их внутри, при каждой
// перерисовке AppRoutes получается «новый» компонент, и React пересоздаёт страницу
// целиком — теряется её состояние (открытая вкладка профиля, сообщения об успехе).
// Страница входа раньше была на /auth, но такие пути nginx отдаёт бэкенду
// (при F5 вместо страницы был JSON 404). Старые ссылки ведём на /login с теми же параметрами.
function LegacyAuthRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/login${search}`} replace />;
}

function RedirectToLogin() {
  const location = useLocation();
  return <Navigate to="/login?tab=login" replace state={{ from: location.pathname }} />;
}

function RequireAuth({ user, children }) {
  if (!user) return <RedirectToLogin />;
  return children;
}

function RequireAdmin({ user, children }) {
  if (!user) return <RedirectToLogin />;
  if (!canAccessAdmin(user)) return <Navigate to="/profile?access=denied" replace />;
  return children;
}

function RequireTpmpkAdmin({ user, children }) {
  if (!user) return <RedirectToLogin />;
  if (!canAccessTpmpkAdmin(user)) return <Navigate to="/profile?access=denied" replace />;
  return children;
}

function RequireDomuAdmin({ user, children }) {
  if (!user) return <RedirectToLogin />;
  if (!canAccessDomuAdmin(user)) return <Navigate to="/profile?access=denied" replace />;
  return children;
}

function AppRoutes() {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentUser, setCurrentUser] = useState(() => getStoredUser());
  const [articles, setArticles] = useState(() => getStoredArticles());
  const [apiCommonNews, setApiCommonNews] = useState([]);
  const [apiDomuNews, setApiDomuNews] = useState([]);
  const [apiEventsNews, setApiEventsNews] = useState([]);
  const [apiMethodikaNews, setApiMethodikaNews] = useState([]);
  const [apiProfileNews, setApiProfileNews] = useState([]);
  const [apiNokoNews, setApiNokoNews] = useState([]);
  const [apiKonkursyNews, setApiKonkursyNews] = useState([]);
  const [apiDeyatelnostNews, setApiDeyatelnostNews] = useState([]);
  const [apiArchivNews, setApiArchivNews] = useState([]);

  const currentUserFullName = useMemo(() => {
    const fio = [
      currentUser?.lastName || currentUser?.last_name,
      currentUser?.firstName || currentUser?.first_name,
      currentUser?.middleName || currentUser?.middle_name,
    ].filter(Boolean).join(" ");
    return currentUser?.full_name || currentUser?.fullName || fio || currentUser?.author_name || currentUser?.email || "Редакция ИМЦРО";
  }, [currentUser]);

  useEffect(() => {
    persistArticles(articles);
  }, [articles]);

  const saveArticle = useCallback((article) => {
    const now = new Date().toISOString().slice(0, 10);
    setArticles((prev) => {
      const exists = prev.find((item) => item.id === article.id);
      const authorName = article.full_name || article.author_name || article.author || currentUserFullName;
      if (exists) {
        return prev.map((item) => item.id === article.id ? {
          ...item,
          ...article,
          updatedAt: now,
          author: authorName,
          author_name: authorName,
          full_name: authorName,
          author_id: article.author_id || item.author_id || currentUser?.id || null,
        } : item);
      }
      return [...prev, {
        ...article,
        publishing_scope: article.publishing_scope || "imcro_only",
        id: Date.now(),
        createdAt: now,
        updatedAt: now,
        author: authorName,
        author_name: authorName,
        full_name: authorName,
        author_id: article.author_id || currentUser?.id || null,
      }];
    });
  }, [currentUser?.id, currentUserFullName]);

  const deleteArticle = useCallback((id) => {
    setArticles((prev) => prev.filter((article) => article.id !== id));
  }, []);

  const changeArticleStatus = useCallback((id, status) => {
    setArticles((prev) => prev.map((article) =>
      article.id === id ? { ...article, status, updatedAt: new Date().toISOString().slice(0, 10) } : article
    ));
  }, []);

  const loadPublicNews = useCallback(async () => {
    try {
      const [commonRes, domuRes, eventsRes, profileRes, methodikaRes, nokoRes, konkursyRes, deyatelnostRes, archivRes] = await Promise.all([
        fetch(`${API_BASE}/api/news/`),
        fetch(`${API_BASE}/api/dom-uchitelya/news/`),
        fetch(`${API_BASE}/api/events/`),
        fetch(`${API_BASE}/api/profile/news/?limit=200`),
        fetch(`${API_BASE}/api/hub/news/?hub=methodika&limit=100`),
        fetch(`${API_BASE}/api/hub/news/?hub=noko&limit=100`),
        fetch(`${API_BASE}/api/hub/news/?hub=konkursy&limit=100`),
        fetch(`${API_BASE}/api/hub/news/?hub=deyatelnost&limit=100`),
        fetch(`${API_BASE}/api/hub/news/?hub=archiv&limit=100`),
      ]);
      const loadItems = async (response) => {
        if (!response.ok) return [];
        const data = await response.json();
        return removeLegacyDemoArticles(data.items || []).map(apiArticleToNewsItem);
      };
      const [common, domu, events, profile, methodika, noko, konkursy, deyatelnost, archiv] = await Promise.all([
        loadItems(commonRes),
        loadItems(domuRes),
        loadItems(eventsRes),
        loadItems(profileRes),
        loadItems(methodikaRes),
        loadItems(nokoRes),
        loadItems(konkursyRes),
        loadItems(deyatelnostRes),
        loadItems(archivRes),
      ]);
      setApiCommonNews(common);
      setApiDomuNews(domu);
      setApiEventsNews(events);
      setApiProfileNews(profile);
      setApiMethodikaNews(methodika);
      setApiNokoNews(noko);
      setApiKonkursyNews(konkursy);
      setApiDeyatelnostNews(deyatelnost);
      setApiArchivNews(archiv);
    } catch {
      setApiCommonNews([]);
      setApiDomuNews([]);
      setApiEventsNews([]);
      setApiProfileNews([]);
      setApiMethodikaNews([]);
      setApiNokoNews([]);
      setApiKonkursyNews([]);
      setApiDeyatelnostNews([]);
      setApiArchivNews([]);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadPublicNews().finally(() => {
      if (cancelled) return;
    });
    return () => { cancelled = true; };
  }, [loadPublicNews]);

  useEffect(() => {
    if (!getStoredUser()) return;
    apiMe().then((profile) => {
      setCurrentUser((current) => {
        if (!current || !profile) return current;
        const next = { ...current, ...profile };
        storeUser(next);
        return next;
      });
    }).catch(() => {
      // Individual API requests surface their own auth errors; this only warms the saved session.
    });
  }, []);

  useEffect(() => {
    const handleSessionExpired = () => {
      clearStoredUser();
      setCurrentUser(null);
      navigate("/login?tab=login&reason=session-expired", { replace: true });
    };

    window.addEventListener(AUTH_SESSION_EXPIRED_EVENT, handleSessionExpired);
    return () => window.removeEventListener(AUTH_SESSION_EXPIRED_EVENT, handleSessionExpired);
  }, [navigate]);

  const publishedNews = sortNewsByDateDesc(apiCommonNews);
  const eventsNews = sortNewsByDateDesc(apiEventsNews);
  const domuNews = sortNewsByDateDesc(apiDomuNews);
  const methodikaNews = sortNewsByDateDesc(apiMethodikaNews);
  const nokoNews = sortNewsByDateDesc(apiNokoNews);
  const konkursyNews = sortNewsByDateDesc(apiKonkursyNews);
  const deyatelnostNews = sortNewsByDateDesc(apiDeyatelnostNews);
  const archivNews = sortNewsByDateDesc(apiArchivNews);
  const profileNews = useMemo(
    () => {
      const map = new Map();
      [...apiProfileNews, ...methodikaNews, ...nokoNews, ...konkursyNews, ...deyatelnostNews, ...archivNews].forEach((item) => {
        if (!map.has(item.id)) map.set(item.id, item);
      });
      return [...map.values()];
    },
    [apiProfileNews, archivNews, deyatelnostNews, konkursyNews, methodikaNews, nokoNews],
  );
  const allPublicNews = useMemo(() => {
    const map = new Map();
    [...publishedNews, ...eventsNews, ...domuNews, ...profileNews].forEach((item) => {
      if (!map.has(item.id)) map.set(item.id, item);
    });
    return [...map.values()];
  }, [publishedNews, eventsNews, domuNews, profileNews]);

  const openArticle = useCallback((newsItem) => {
    navigate(`/article/${encodeURIComponent(newsItem.slug || newsItem.id)}`, { state: { article: newsItem } });
    window.scrollTo({ top: 0 });
  }, [navigate]);
  const openAuthor = useCallback((newsItem) => {
    navigate(`/authors/${encodeURIComponent(newsItem.authorKey || getAuthorKey(newsItem))}/`, {
      state: { authorName: getAuthorLabel(newsItem) },
    });
    window.scrollTo({ top: 0 });
  }, [navigate]);

  function SvedeniyaAliasRedirect() {
    const targetPath = location.pathname.replace(/^\/svedeniya\/?/, "/sveden/");
    return <Navigate to={`${targetPath}${location.search}${location.hash}`} replace />;
  }

  function LegacyEducationalEventsRedirect() {
    const targetPath = location.pathname.replace(/^\/obrazovatelnaya-programma\/?/, "/obrazovatelnye-sobytiya/");
    return <Navigate to={`${targetPath}${location.search}${location.hash}`} replace />;
  }

  function LegacyPredmetnyeRedirect() {
    const sourcePath = normalizePublicRoute(location.pathname);
    const targetPath = LEGACY_PREDMETNYE_REDIRECTS[sourcePath] || "/metodicheskoe-prostranstvo/";
    return <Navigate to={`${targetPath}${location.search}${location.hash}`} replace />;
  }

  function ArticleNotFoundPage() {
    return (
      <Smart404
        currentUser={currentUser}
        onGoAuth={(tab) => navigate(`/login?tab=${tab || "login"}`)}
        onGoAdmin={goAdmin}
        onGoProfile={() => navigate("/profile")}
      />
    );
  }

  function ArticleRoute() {
    const { id } = useParams();
    const stateArticle = location.state?.article;
    const stateKey = stateArticle ? String(stateArticle.slug || stateArticle.id) : "";
    const freshArticle = allPublicNews.find((item) =>
      String(item.slug || item.id) === id
      || String(item.id) === id
      || (stateKey && (String(item.slug || item.id) === stateKey || String(item.id) === String(stateArticle.articleId || stateArticle.id)))
    );
    const hasLocalArticle = Boolean(freshArticle || stateArticle);
    const [loadedArticle, setLoadedArticle] = useState(null);
    const [articleLoading, setArticleLoading] = useState(true);

    useEffect(() => {
      if (hasLocalArticle) {
        setLoadedArticle(null);
        setArticleLoading(false);
        return undefined;
      }
      let cancelled = false;
      setLoadedArticle(null);
      setArticleLoading(true);
      fetch(`${API_BASE}/api/public/articles/${encodeURIComponent(id)}`)
        .then((response) => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.json();
        })
        .then((articleData) => {
          if (!cancelled) setLoadedArticle(apiArticleToNewsItem(articleData));
        })
        .catch(() => {
          if (!cancelled) setLoadedArticle(null);
        })
        .finally(() => {
          if (!cancelled) setArticleLoading(false);
        });
      return () => { cancelled = true; };
    }, [id, hasLocalArticle]);

    const article = freshArticle || stateArticle || loadedArticle;
    if (articleLoading && !article) return <RouteFallback />;
    if (!article) return <ArticleNotFoundPage />;
    return (
      <ArticlePage
        article={article}
        onBack={() => navigate(location.state?.from || "/novosti/")}
        currentUser={currentUser}
        onGoAuth={(tab) => navigate(`/login?tab=${tab || "login"}`)}
        onGoAdmin={goAdmin}
        onGoProfile={() => navigate("/profile")}
        onOpenAuthor={openAuthor}
      />
    );
  }

  function MethodikaArticleRoute() {
    const { predmetSlug, articleSlug } = useParams();
    const stateArticle = location.state?.article;
    const stateKey = stateArticle ? String(stateArticle.slug || stateArticle.id) : "";
    const freshArticle = methodikaNews.find((item) =>
      methodikaSubjectSlug(item.methodika_subject || "") === predmetSlug
      && (
        String(item.slug || item.id) === articleSlug
        || String(item.id) === articleSlug
        || (stateKey && (String(item.slug || item.id) === stateKey || String(item.id) === String(stateArticle.articleId || stateArticle.id)))
      )
    );
    const article = freshArticle || stateArticle;
    if (!article) return <Navigate to="/metodicheskoe-prostranstvo/" replace />;
    return (
      <ArticlePage
        article={article}
        onBack={() => navigate(getMethodikaArticleBackPath(article))}
        currentUser={currentUser}
        onGoAuth={(tab) => navigate(`/login?tab=${tab || "login"}`)}
        onGoAdmin={goAdmin}
        onGoProfile={() => navigate("/profile")}
        onOpenAuthor={openAuthor}
      />
    );
  }

  const handleLogin = useCallback((user) => {
    storeUser(user);
    setCurrentUser(user);
    void loadPublicNews();
    navigate("/profile", { replace: true });
  }, [loadPublicNews, navigate]);

  const handleLogout = useCallback(() => {
    clearStoredUser();
    setCurrentUser(null);
    void loadPublicNews();
    navigate("/login?tab=login", { replace: true });
  }, [loadPublicNews, navigate]);

  const handleUserUpdated = useCallback((profile) => {
    setCurrentUser((current) => {
      const next = { ...current, ...profile };
      storeUser(next);
      return next;
    });
  }, []);

  const adminTarget = canAccessAdmin(currentUser)
    ? "/admin"
    : canAccessDomuAdmin(currentUser)
      ? "/admin/dom-uchitelya/"
      : null;
  const goAdmin = adminTarget ? () => navigate(adminTarget) : null;

  const tpmpkPublicProps = {
    currentUser,
    onGoAuth: (tab) => navigate(`/login?tab=${tab || "login"}`),
    onGoAdmin: goAdmin,
    onGoProfile: () => navigate("/profile"),
  };
  const publicPageProps = {
    currentUser,
    onGoAuth: (tab) => navigate(`/login?tab=${tab || "login"}`),
    onGoAdmin: goAdmin,
    onGoProfile: () => navigate("/profile"),
  };

  return (
    <>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
        <Route
          path="/"
          element={
            <HomePage
              onGoAuth={(tab) => navigate(`/login?tab=${tab || "login"}`)}
              onGoAdmin={goAdmin}
              onGoProfile={() => navigate("/profile")}
              currentUser={currentUser}
              publishedNews={publishedNews}
              eventsNews={eventsNews}
              onOpenArticle={openArticle}
              onOpenAuthor={openAuthor}
            />
          }
        />
        <Route
          path="/login"
          element={
            currentUser
              ? <Navigate to="/profile" replace />
              : <AuthPage onLogin={handleLogin} />
          }
        />
        <Route path="/auth" element={<LegacyAuthRedirect />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route
          path="/admin/tpmpk/*"
          element={
            <RequireTpmpkAdmin user={currentUser}>
              <TpmpkAdmin currentUser={currentUser} onLogout={handleLogout} />
            </RequireTpmpkAdmin>
          }
        />
        <Route
          path="/admin/dom-uchitelya/*"
          element={
            <RequireDomuAdmin user={currentUser}>
              <DomUchitelyaAdmin
                currentUser={currentUser}
                articles={articles}
                saveArticle={saveArticle}
                deleteArticle={deleteArticle}
                changeArticleStatus={changeArticleStatus}
                onArticlesChanged={loadPublicNews}
                onLogout={handleLogout}
              />
            </RequireDomuAdmin>
          }
        />
        <Route
          path="/admin/*"
          element={
            <RequireAdmin user={currentUser}>
              <AdminPage
                currentUser={currentUser}
                articles={articles}
                saveArticle={saveArticle}
                deleteArticle={deleteArticle}
                changeArticleStatus={changeArticleStatus}
                onArticlesChanged={loadPublicNews}
              />
            </RequireAdmin>
          }
        />
        <Route path="/article/:id" element={<ArticleRoute />} />
        <Route path="/search" element={<SearchPage {...publicPageProps} />} />
        <Route path="/praktiki/" element={<PracticesPage {...publicPageProps} />} />
        <Route path="/praktiki/podat/" element={<PracticeSubmitPage {...publicPageProps} />} />
        <Route path="/praktiki/:slug/" element={<PracticeDetailPage {...publicPageProps} />} />
        <Route path="/novosti/" element={<CommonNewsPage {...publicPageProps} newsItems={publishedNews} onOpenArticle={openArticle} onOpenAuthor={openAuthor} />} />
        <Route path="/bezopasnost/" element={<SafetyPage {...publicPageProps} newsItems={profileNews} onOpenArticle={openArticle} />} />
        <Route path="/dom-uchitelya/novosti/" element={<DomUchitelyaNewsPage {...publicPageProps} newsItems={domuNews} onOpenArticle={openArticle} onOpenAuthor={openAuthor} />} />
        {DOMU_ARTICLE_SECTIONS.map((section) => (
          <Route
            key={section.path}
            path={section.path}
            element={<DomUchitelyaArticleSectionPage {...publicPageProps} section={section} newsItems={domuNews} onOpenArticle={openArticle} onOpenAuthor={openAuthor} />}
          />
        ))}
        {DOMU_SECTIONS.filter((section) => section.path !== "/dom-uchitelya/novosti/" && !DOMU_ARTICLE_SECTIONS.some((articleSection) => articleSection.path === section.path)).map((section) => (
          <Route key={section.path} path={section.path} element={<DomUchitelyaStaticPage {...publicPageProps} section={section} />} />
        ))}
        {DOMU_LEGACY_REDIRECTS.map((route) => (
          <Route
            key={route.from}
            path={route.from}
            element={<Navigate to={route.to} replace />}
          />
        ))}
        {LEGACY_METHODIKA_REDIRECTS.map((page) => (
          <Route
            key={page.path}
            path={page.path}
            element={<MethodikaStaticPage {...publicPageProps} page={page} newsItems={methodikaNews} onOpenArticle={openArticle} onOpenAuthor={openAuthor} />}
          />
        ))}
        <Route path="/metodika/" element={<Navigate to="/metodicheskoe-prostranstvo/" replace />} />
        <Route path="/metodika/:predmetSlug/:articleSlug/" element={<MethodikaArticleRoute />} />
        <Route path="/metodika/:predmetSlug/" element={<MethodikaSubjectPage {...publicPageProps} newsItems={methodikaNews} />} />
        <Route path="/metodicheskoe-prostranstvo/" element={<MethodikaHomePage {...publicPageProps} newsItems={methodikaNews} />} />
        <Route path="/predmetnye-oblasti/*" element={<LegacyPredmetnyeRedirect />} />

        <Route path="/noko/" element={<NokoHomePage {...publicPageProps} />} />
        {SECTION_DETAIL_ROUTES.map(({ path, node }) => (
          <Route
            key={path}
            path={path}
            element={<SectionRoutePage {...publicPageProps} node={node} newsItems={profileNews} onOpenArticle={openArticle} />}
          />
        ))}
        <Route path="/konkursy/dlya-detey/" element={<Navigate to="/konkursy/" replace />} />
        {LEGACY_NOKO_SECTION_ROUTES.map((section) => (
          <Route
            key={section.path}
            path={section.path}
            element={<NokoSectionPage {...publicPageProps} section={section} newsItems={nokoNews} onOpenArticle={openArticle} onOpenAuthor={openAuthor} />}
          />
        ))}

        {HUB_HOME_PAGE_ROUTES.filter((route) => route.path !== "/noko/").map((route) => (
          <Route
            key={route.path}
            path={route.path}
            element={<HubHomeRoutePage {...publicPageProps} config={route.config} path={route.path} newsItems={[...profileNews, ...eventsNews]} />}
          />
        ))}

        {KONKURSY_ROUTES.map((section) => (
          <Route
            key={section.path}
            path={section.path}
            element={<KonkursySectionPage {...publicPageProps} section={section} newsItems={konkursyNews} onOpenArticle={openArticle} onOpenAuthor={openAuthor} />}
          />
        ))}

        {DEYATELNOST_ROUTES.map((section) => (
          <Route
            key={section.path}
            path={section.path}
            element={<DeyatelnostSectionPage {...publicPageProps} section={section} newsItems={deyatelnostNews} onOpenArticle={openArticle} onOpenAuthor={openAuthor} />}
          />
        ))}

        <Route path="/archiv/" element={<ArchivHomePage {...publicPageProps} />} />
        {ARCHIV_ROUTES.map((section) => (
          <Route
            key={section.path}
            path={section.path}
            element={<ArchivSectionPage {...publicPageProps} section={section} newsItems={archivNews} onOpenArticle={openArticle} onOpenAuthor={openAuthor} />}
          />
        ))}
        <Route path="/authors/:authorKey/" element={<AuthorArticlesPage {...publicPageProps} allNews={allPublicNews} onOpenArticle={openArticle} />} />
        <Route
          path="/tpmpk/zapis"
          element={
            <TpmpkZapisPage
              currentUser={currentUser}
              onGoAuth={(tab) => navigate(`/login?tab=${tab || "login"}`)}
              onGoAdmin={goAdmin}
              onGoProfile={() => navigate("/profile")}
            />
          }
        />
        <Route
          path="/sveden/*"
          element={
            <SvedeniyaPage
              currentUser={currentUser}
              onGoAuth={(tab) => navigate(`/login?tab=${tab || "login"}`)}
              onGoAdmin={goAdmin}
              onGoProfile={() => navigate("/profile")}
            />
          }
        />
        <Route path="/svedeniya/*" element={<SvedeniyaAliasRedirect />} />
        <Route path="/obrazovatelnaya-programma/*" element={<LegacyEducationalEventsRedirect />} />
        <Route path="/tpmpk/dokumenty/" element={<DokumentyPage {...tpmpkPublicProps} />} />
        <Route path="/tpmpk/blanki/" element={<BlankiPage {...tpmpkPublicProps} />} />
        <Route path="/tpmpk/grafik/" element={<GrafikPage {...tpmpkPublicProps} />} />
        <Route path="/tpmpk/sostav/" element={<SostavPage {...tpmpkPublicProps} />} />
        <Route path="/tpmpk/npa/" element={<NpaPage {...tpmpkPublicProps} />} />
        <Route path="/tpmpk/faq/" element={<FaqPage {...tpmpkPublicProps} />} />
        <Route path="/tpmpk/dlya-roditeley/" element={<DlyaRoditeleyPage {...tpmpkPublicProps} />} />
        <Route path="/tpmpk/dlya-pedagogov/" element={<DlyaPedagogovPage {...tpmpkPublicProps} />} />
        <Route path="/tpmpk/kontakty/" element={<KontaktyPage {...tpmpkPublicProps} />} />
        <Route
          path="/profile"
          element={
            <RequireAuth user={currentUser}>
              <ProfilePage
                user={currentUser}
                onBack={() => navigate("/")}
                onAdmin={goAdmin}
                onTpmpkAdmin={() => navigate("/admin/tpmpk")}
                onLogout={handleLogout}
                onUserUpdated={handleUserUpdated}
              />
            </RequireAuth>
          }
        />
        <Route
          path="*"
          element={
            <Smart404
              currentUser={currentUser}
              onGoAuth={(tab) => navigate(`/login?tab=${tab || "login"}`)}
              onGoAdmin={goAdmin}
              onGoProfile={() => navigate("/profile")}
            />
          }
        />
        </Routes>
      </Suspense>
      <DeferredChatBot disabled={location.pathname.startsWith("/admin")} />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AppRoutes />
    </BrowserRouter>
  );
}
