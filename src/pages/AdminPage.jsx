import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { API_BASE } from "../constants/index.js";
import GenerateSingle from "../components/certificates/GenerateSingle.jsx";
import GenerateBatch from "../components/certificates/GenerateBatch.jsx";
import TemplateConstructor from "../components/certificates/TemplateConstructor.jsx";
import AnswerQualityStats from "../components/chat/AnswerQualityStats.jsx";
import ChatSettings from "../components/chat/ChatSettings.jsx";
import ArticlesModule from "../features/admin/ArticlesModule.jsx";
import PracticesModule from "../features/admin/PracticesModule.jsx";
import AuditLogModule from "../features/admin/AuditLogModule.jsx";
import UsersRolesModule from "../features/admin/UsersRolesModule.jsx";
import ContactInfoModule from "../features/admin/ContactInfoModule.jsx";
import AdminLayout from "../features/admin/AdminLayout.jsx";
import DashboardModule from "../features/admin/DashboardModule.jsx";
import { canManageUsers, hasPermission } from "../auth.js";
import { authHeaders, getStoredAccessToken } from "../utils/authHeaders.js";

const ADMIN_MODULES = [
  { key: "dashboard", path: "/admin/dashboard", label: "Дашборд", icon: "dashboard" },
  { key: "articles", path: "/admin/articles", label: "Статьи", icon: "articles" },
  { key: "practices", path: "/admin/practices", label: "Каталог практик", icon: "practices" },
  { key: "issue", path: "/admin/certificates", label: "Выпуск грамот", icon: "issue" },
  { key: "editor", path: "/admin/templates", label: "Конструктор шаблонов", icon: "editor" },
  { key: "users", path: "/admin/users", label: "Пользователи и роли", icon: "users" },
  { key: "audit", path: "/admin/audit", label: "Журнал действий", icon: "audit" },
  { key: "contacts", path: "/admin/contacts", label: "Контактная информация", icon: "contacts" },
  {
    key: "assistant",
    path: "/admin/assistant",
    label: "Виртуальный ассистент",
    icon: "chat",
    children: [
      { key: "assistant-chat-settings", path: "/admin/assistant/chat", label: "Настройка чата" },
      { key: "assistant-answer-quality", path: "/admin/assistant/quality", label: "Качество ответа" },
    ],
  },
];

const ASSISTANT_LEGACY_PATHS = [
  { from: "/admin/chat", to: "/admin/assistant/chat" },
  { from: "/admin/chat-quality", to: "/admin/assistant/quality" },
];

const MODULE_META = {
  dashboard: {
    title: "Дашборд",
    subtitle: "Сводка по материалам, выпуску грамот и управлению порталом",
  },
  articles: {
    title: "Статьи",
    subtitle: "Управление новостями, событиями и информационными материалами портала",
  },
  practices: {
    title: "Каталог практик",
    subtitle: "Приём, экспертиза и публикация образовательных практик",
  },
  issue: {
    title: "Выпуск грамот",
    subtitle: "Формирование PDF для одного участника или группы участников",
  },
  editor: {
    title: "Конструктор шаблонов",
    subtitle: "Рабочий редактор бланков, текстовых блоков и подписей",
  },
  assistant: {
    title: "Виртуальный ассистент",
    subtitle: "Настройки, тестовый чат и качество ответов виртуального ассистента",
  },
  users: {
    title: "Пользователи и роли",
    subtitle: "Учётные записи сотрудников, роли и матрица прав",
  },
  audit: {
    title: "Журнал действий",
    subtitle: "События администрирования и изменения данных портала",
  },
  contacts: {
    title: "Контактная информация",
    subtitle: "Редактирование ответственных лиц и каналов связи на страницах сайта",
  },
};

function isModulePath(pathname, modulePath) {
  const currentPath = pathname.replace(/\/+$/, "") || "/";
  const targetPath = modulePath.replace(/\/+$/, "") || "/";
  return currentPath === targetPath || currentPath.startsWith(`${targetPath}/`);
}

function isAssistantModulePath(pathname) {
  return isModulePath(pathname, "/admin/assistant") || ASSISTANT_LEGACY_PATHS.some((path) => isModulePath(pathname, path.from));
}

function getActiveAdminModule(pathname) {
  return ADMIN_MODULES.find((module) => (
    module.key === "assistant" ? isAssistantModulePath(pathname) : isModulePath(pathname, module.path)
  )) || ADMIN_MODULES[0];
}

function getAssistantView(pathname) {
  return isModulePath(pathname, "/admin/assistant/quality") ? "quality" : "chat";
}

function IssueModule({ templates }) {
  const navigate = useNavigate();
  const [subTab, setSubTab] = useState("single");
  const subTabs = [
    { key: "single", label: "Одному участнику" },
    { key: "batch", label: "Группе участников" },
  ];

  return (
    <section className="issue-admin">
      <style>{`
        .issue-admin {
          --admin-primary: #19789c;
          --admin-primary-dark: #004f75;
        }
        .issue-tabs {
          display: flex;
          gap: 30px;
          border-bottom: 1px solid #cdd8df;
          margin-bottom: 26px;
        }
        .issue-tab {
          min-height: 46px;
          border: 0;
          border-bottom: 3px solid transparent;
          background: transparent;
          color: #1f2d35;
          font: inherit;
          font-size: 15px;
          font-weight: 850;
          cursor: pointer;
          padding: 0 4px;
        }
        .issue-tab.is-active {
          border-bottom-color: var(--admin-primary);
          color: var(--admin-primary-dark);
        }
        .issue-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          margin-bottom: 18px;
          flex-wrap: wrap;
        }
        .issue-constructor-link {
          min-height: 42px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 1px solid var(--admin-primary);
          border-radius: 8px;
          background: var(--admin-primary);
          color: #fff;
          padding: 0 16px;
          font: inherit;
          font-size: 14px;
          font-weight: 850;
          cursor: pointer;
          box-shadow: 0 10px 22px rgba(25, 120, 156, .2);
        }
        .issue-constructor-link:hover {
          background: var(--admin-primary-dark);
          border-color: var(--admin-primary-dark);
        }
        .issue-empty-state {
          display: grid;
          justify-items: center;
          gap: 12px;
          padding: 46px 24px;
          border: 1px dashed #b9cbd4;
          border-radius: 8px;
          background: #fff;
          text-align: center;
          box-shadow: 0 10px 28px rgba(15, 23, 42, .05);
        }
        .issue-empty-state strong {
          color: var(--admin-primary-dark);
          font-size: 20px;
        }
        .issue-empty-state p {
          max-width: 580px;
          margin: 0;
          color: #667783;
          line-height: 1.55;
          font-weight: 650;
        }
      `}</style>

      <div className="issue-head">
        <div className="issue-tabs" role="tablist" aria-label="Режим выпуска грамот">
          {subTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={subTab === tab.key}
              className={`issue-tab${subTab === tab.key ? " is-active" : ""}`}
              onClick={() => setSubTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button type="button" className="issue-constructor-link" onClick={() => navigate("/admin/templates")}>
          Открыть конструктор шаблонов
        </button>
      </div>

      {templates.length === 0 && (
        <div className="issue-empty-state">
          <strong>Нет доступных шаблонов</strong>
          <p>Создайте шаблон в конструкторе, чтобы начать выпуск грамот для одного участника или группы.</p>
          <button type="button" className="issue-constructor-link" onClick={() => navigate("/admin/templates")}>
            Перейти в конструктор шаблонов
          </button>
        </div>
      )}

      {templates.length > 0 && subTab === "single" && <GenerateSingle templates={templates} />}
      {templates.length > 0 && subTab === "batch" && <GenerateBatch templates={templates} />}
    </section>
  );
}

function PlaceholderModule({ title, children }) {
  return (
    <section className="admin-placeholder">
      <h2>{title}</h2>
      <p>{children}</p>
    </section>
  );
}

function AccessDenied({ title }) {
  return (
    <section className="admin-access-card" role="alert">
      <h2>{title}</h2>
      <p>У текущей учётной записи нет прав для работы с этим разделом.</p>
    </section>
  );
}

function AssistantModule({ currentUser, view }) {
  const canManageAssistantSettings = canManageUsers(currentUser);
  const canViewQuality = canManageAssistantSettings || hasPermission(currentUser, "audit_log", "view");

  if (view === "quality") {
    return canViewQuality ? <AnswerQualityStats /> : <AccessDenied title="Качество ответа" />;
  }

  return canManageAssistantSettings ? <ChatSettings /> : <AccessDenied title="Настройка чата" />;
}

export default function AdminPage({ currentUser, onArticlesChanged }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [templates, setTemplates] = useState([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);

  const permissions = useMemo(() => ({
    dashboard: true,
    articles: hasPermission(currentUser, "articles", "view"),
    practices: hasPermission(currentUser, "articles", "view"),
    issue: hasPermission(currentUser, "certificates", "view"),
    editor: hasPermission(currentUser, "certificate_templates", "view"),
    users: canManageUsers(currentUser),
    audit: hasPermission(currentUser, "audit_log", "view"),
    assistant: hasPermission(currentUser, "audit_log", "view") || canManageUsers(currentUser),
    contacts: hasPermission(currentUser, "contact_info", "view"),
  }), [currentUser]);

  const activeModule = getActiveAdminModule(location.pathname);
  const activeKey = activeModule.key;
  const assistantView = getAssistantView(location.pathname);
  const needsTemplates = activeKey === "issue" || activeKey === "editor";
  const meta = MODULE_META[activeKey] || MODULE_META.dashboard;

  const loadTemplates = useCallback(async () => {
    if (!needsTemplates || !getStoredAccessToken()) {
      setLoadingTemplates(false);
      return;
    }
    setLoadingTemplates(true);
    try {
      const res = await fetch(`${API_BASE}/certificates/templates`, {
        headers: authHeaders(),
      });
      if (res.ok) setTemplates(await res.json());
    } catch (e) {
      console.error("Ошибка загрузки шаблонов:", e);
    } finally {
      setLoadingTemplates(false);
    }
  }, [needsTemplates]);

  useEffect(() => {
    const legacyAssistantPath = ASSISTANT_LEGACY_PATHS.find((path) => isModulePath(location.pathname, path.from));
    if (location.pathname === "/admin" || location.pathname === "/admin/") {
      navigate("/admin/dashboard", { replace: true });
    } else if (isModulePath(location.pathname, "/admin/settings")) {
      navigate("/admin/dashboard", { replace: true });
    } else if (location.pathname === "/admin/assistant" || location.pathname === "/admin/assistant/") {
      navigate("/admin/assistant/chat", { replace: true });
    } else if (legacyAssistantPath) {
      navigate(legacyAssistantPath.to, { replace: true });
    }
  }, [location.pathname, navigate]);

  useEffect(() => {
    document.title = `${meta.title} - ИМЦРО`;
    loadTemplates();
    return () => {
      document.title = "МКУ развития образования города Иркутска";
    };
  }, [loadTemplates, meta.title]);

  let content;
  if (!permissions[activeKey]) {
    content = <AccessDenied title={meta.title} />;
  } else if (needsTemplates && loadingTemplates) {
    content = (
      <div className="admin-placeholder">
        <h2>Загрузка данных</h2>
        <p>Получаем список шаблонов грамот.</p>
      </div>
    );
  } else if (activeKey === "dashboard") {
    content = <DashboardModule currentUser={currentUser} />;
  } else if (activeKey === "issue") {
    content = <IssueModule templates={templates} />;
  } else if (activeKey === "editor") {
    content = <TemplateConstructor templates={templates} onTemplatesSaved={loadTemplates} />;
  } else if (activeKey === "articles") {
    content = (
      <ArticlesModule
        currentUser={currentUser}
        onArticlesChanged={onArticlesChanged}
        initialCreate={location.pathname.startsWith("/admin/articles/new")}
        onEditorClose={() => {
          if (location.pathname.startsWith("/admin/articles/new")) navigate("/admin/articles", { replace: true });
        }}
        onNewArticle={() => navigate("/admin/articles/new")}
      />
    );
  } else if (activeKey === "practices") {
    content = <PracticesModule />;
  } else if (activeKey === "assistant") {
    content = <AssistantModule currentUser={currentUser} view={assistantView} />;
  } else if (activeKey === "users") {
    content = <UsersRolesModule currentUser={currentUser} />;
  } else if (activeKey === "audit") {
    content = <AuditLogModule />;
  } else if (activeKey === "contacts") {
    content = <ContactInfoModule canEdit={hasPermission(currentUser, "contact_info", "edit")} />;
  } else {
    content = <DashboardModule currentUser={currentUser} />;
  }

  return (
    <AdminLayout
      modules={ADMIN_MODULES.filter((module) => module.key !== "contacts" || permissions.contacts)}
      activeKey={activeKey}
      title={meta.title}
      subtitle={meta.subtitle}
      currentUser={currentUser}
    >
      {content}
    </AdminLayout>
  );
}
