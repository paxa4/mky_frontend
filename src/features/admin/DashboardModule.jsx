import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "../../constants/index.js";
import { canManageUsers, hasPermission, ROLE_LABELS } from "../../auth.js";
import { authHeaders } from "../../utils/authHeaders.js";
import "./DashboardModule.css";

function formatDate(value) {
  return value ? new Date(value).toLocaleString("ru-RU") : "—";
}

function activitySubject(row) {
  const details = row.details || {};
  if (details.title) return details.title;
  if (details.template_name) return [details.template_name, details.recipient_name, details.count ? `${details.count} грамот` : ""].filter(Boolean).join(" · ");
  if (details.role) return `Роль: ${ROLE_LABELS[details.role] || details.role}`;
  const user = details.after || details.before;
  if (user) return [user.last_name, user.first_name, user.middle_name].filter(Boolean).join(" ") || user.email;
  return details.email || "";
}

function fileUrl(value) {
  return /^https?:\/\//i.test(value) ? value : `${API_BASE}/${value.replace(/^\/+/, "")}`;
}

function ListState({ loading, error, empty, children }) {
  if (loading) return <p className="dashboard-empty" role="status">Загрузка…</p>;
  if (error) return <p className="dashboard-empty">Данные не загружены.</p>;
  if (empty) return <p className="dashboard-empty">Записей пока нет.</p>;
  return <div className="dashboard-list">{children}</div>;
}

export default function DashboardModule({ currentUser }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestRef = useRef(null);

  const load = useCallback(async () => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_BASE}/api/admin/dashboard/`, {
        headers: authHeaders(), signal: controller.signal, cache: "no-store",
      });
      if (!response.ok) throw new Error("Не удалось загрузить дашборд. Попробуйте обновить данные.");
      const result = await response.json();
      if (!controller.signal.aborted) setData(result);
    } catch (err) {
      if (!controller.signal.aborted) {
        setData(null);
        setError(err.message || "Не удалось загрузить дашборд.");
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    window.addEventListener("focus", load);
    return () => {
      window.removeEventListener("focus", load);
      requestRef.current?.abort();
    };
  }, [load]);

  const available = data?.available || {
    articles: hasPermission(currentUser, "articles", "view"),
    certificates: hasPermission(currentUser, "certificates", "edit"),
    users: canManageUsers(currentUser),
    activity: hasPermission(currentUser, "audit_log", "view"),
  };
  const metrics = data?.metrics || {};
  const cards = [
    ["articles", "Материалов в работе", metrics.articles_in_progress, `${data?.own_articles ? "Ваши черновики" : "Черновики"} и запланированные публикации`],
    ["articles", "Опубликовано статей", metrics.published_articles, data?.own_articles ? "Ваши статьи, доступные на портале" : "Статьи, доступные на портале"],
    ["certificates", "Выпущено грамот", metrics.certificates_this_year, `${data?.own_certificates ? "Вами за" : "За"} ${data?.academic_year || "текущий"} учебный год`],
    ["users", "Активных пользователей", metrics.active_users, "Включённые учётные записи"],
  ].filter(([module]) => available[module]);
  const actions = [
    [hasPermission(currentUser, "articles", "edit") && available.articles, "Создать статью", "/admin/articles/new"],
    [available.certificates, "Выпустить грамоту", "/admin/certificates"],
    [hasPermission(currentUser, "certificate_templates", "view"), "Открыть конструктор", "/admin/templates"],
    [available.users, "Управление пользователями", "/admin/users"],
  ].filter(([allowed]) => allowed);
  const activity = data?.activity || [];
  const articles = data?.latest_articles || [];
  const certificates = data?.latest_certificates || [];
  const listState = { loading, error };

  return (
    <section className="dashboard-admin" aria-busy={loading}>
      <div className="dashboard-toolbar">
        <span>{data?.updated_at ? `Обновлено: ${formatDate(data.updated_at)}` : "Данные портала"}</span>
        <button className="dashboard-action" type="button" onClick={load} disabled={loading}>{loading ? "Загрузка…" : "Обновить"}</button>
      </div>
      {error && <div className="dashboard-error" role="alert">{error}</div>}
      <div className="dashboard-stats">
        {cards.map(([, label, value, hint]) => (
          <div className="dashboard-card dashboard-stat" key={label}>
            <span>{label}</span>
            <strong>{loading || value == null ? "—" : value.toLocaleString("ru-RU")}</strong>
            <small>{hint}</small>
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        {actions.length > 0 && <section className="dashboard-card dashboard-section">
          <h2>Быстрые действия</h2>
          <p>Основные задачи администратора без лишних переходов.</p>
          <div className="dashboard-actions">{actions.map(([, label, path]) => (
            <button key={label} type="button" className="dashboard-action" onClick={() => navigate(path)}>{label}</button>
          ))}</div>
        </section>}
        {available.activity && <section className="dashboard-card dashboard-section">
          <h3>Последние действия</h3>
          <ListState {...listState} empty={!activity.length}>{activity.map(row => (
            <div className="dashboard-row" key={row.id}>
              <div><strong>{row.action}</strong><span>{[row.user_name || row.user_email || "Система", activitySubject(row)].filter(Boolean).join(" · ")}</span></div>
              <span className="dashboard-badge">{formatDate(row.created_at)}</span>
            </div>
          ))}</ListState>
        </section>}
        {available.articles && <section className="dashboard-card dashboard-section">
          <h3>Последние статьи</h3>
          <ListState {...listState} empty={!articles.length}>{articles.map(row => (
            <div className="dashboard-row" key={row.id}>
              <div><strong>{row.title}</strong><span>{formatDate(row.updated_at)}</span></div>
              <span className="dashboard-badge">{row.status === "published" ? (row.published_at && Date.parse(row.published_at) > Date.parse(data.updated_at) ? "Запланировано" : "Опубликовано") : row.status === "archive" ? "Архив" : "Черновик"}</span>
            </div>
          ))}</ListState>
        </section>}
        {available.certificates && <section className="dashboard-card dashboard-section">
          <h3>Последние выпущенные грамоты</h3>
          <ListState {...listState} empty={!certificates.length}>{certificates.map(row => (
            <div className="dashboard-row" key={row.id}>
              <div><strong>{row.template_name}</strong><span>{row.recipient_name || "Получатель не указан"} · {formatDate(row.generated_at)}</span></div>
              <a className="dashboard-badge dashboard-file" href={fileUrl(row.file_url)} target="_blank" rel="noreferrer">Открыть PDF</a>
            </div>
          ))}</ListState>
        </section>}
      </div>
    </section>
  );
}
