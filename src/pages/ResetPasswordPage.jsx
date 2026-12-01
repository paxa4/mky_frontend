import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { apiResetPassword } from "../api.js";
import { PASSWORD_MIN_LENGTH, passwordRuleError } from "../utils/passwordRules.js";

// Страница, на которую ведёт ссылка из письма «Восстановление пароля»: /reset-password?token=...
// Путь специально не /auth/...: такие адреса nginx отправляет на бэкенд.
export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [form, setForm] = useState({ password: "", repeat: "" });
  const [showPass, setShowPass] = useState(false);
  const [state, setState] = useState({ status: "idle", message: "" }); // idle | saving | success | error | invalid

  const ruleError = form.password ? passwordRuleError(form.password) : "";
  const mismatch = form.repeat && form.password !== form.repeat ? "Пароли не совпадают" : "";
  const canSubmit = token && form.password && form.repeat && !ruleError && !mismatch && state.status !== "saving";

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canSubmit) return;
    setState({ status: "saving", message: "" });
    try {
      const data = await apiResetPassword(token, form.password);
      setState({ status: "success", message: data?.message || "Пароль изменён." });
    } catch (err) {
      // 400 — ссылка устарела или уже использована: форма больше не поможет, нужна новая ссылка
      setState({
        status: err?.status === 400 ? "invalid" : "error",
        message: err?.message || "Не удалось сменить пароль.",
      });
    }
  };

  return (
    <div className="reset-page">
      <style>{`
        .reset-page {
          min-height: 100vh; display: grid; place-items: center; padding: 24px 16px;
          font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          color: #0F172A; background: #477799;
        }
        .reset-card {
          width: min(100%, 480px); padding: 32px; border-radius: 28px;
          background: rgba(255,255,255,.94); box-shadow: 0 24px 70px rgba(15,23,42,.12);
        }
        .reset-card h1 { margin: 0 0 10px; font-size: 24px; line-height: 1.2; text-align: center; }
        .reset-card p { margin: 0 0 22px; color: #475569; line-height: 1.6; text-align: center; }
        .reset-form { display: grid; gap: 14px; }
        .reset-form label { display: block; margin-bottom: 6px; color: #475569; font-size: 13px; font-weight: 800; }
        .reset-input {
          width: 100%; min-height: 48px; padding: 0 14px; border: 1.5px solid #E2E8F0; border-radius: 14px;
          background: #F8FAFC; font: inherit; font-size: 15px; box-sizing: border-box;
        }
        .reset-input:focus { outline: none; border-color: #1F5073; background: #fff; }
        .reset-hint { margin-top: 6px; font-size: 13px; color: #64748B; }
        .reset-hint.error { color: #B91C1C; font-weight: 700; }
        .reset-show { display: flex; align-items: center; gap: 8px; font-size: 14px; color: #475569; cursor: pointer; }
        .reset-btn {
          width: 100%; min-height: 50px; border: 0; border-radius: 16px; color: #fff; background: #1F5073;
          font: inherit; font-size: 16px; font-weight: 800; cursor: pointer;
        }
        .reset-btn:disabled { opacity: .5; cursor: default; }
        .reset-error {
          padding: 12px 14px; border-radius: 14px; color: #B91C1C; background: #FEF2F2;
          border: 1px solid #FECACA; font-size: 14px; font-weight: 700; line-height: 1.5;
        }
      `}</style>

      <div className="reset-card">
        {!token || state.status === "invalid" ? (
          <>
            <h1>Ссылка не работает</h1>
            <p>
              {state.message || "В ссылке нет кода. Откройте ссылку из письма целиком."}
              {" "}Ссылка действует 1 час и только один раз.
            </p>
            <button className="reset-btn" onClick={() => navigate("/login?tab=forgot")}>Запросить новую ссылку</button>
          </>
        ) : state.status === "success" ? (
          <>
            <h1>Пароль изменён</h1>
            <p>{state.message}</p>
            <button className="reset-btn" onClick={() => navigate("/login?tab=login")}>Войти</button>
          </>
        ) : (
          <>
            <h1>Новый пароль</h1>
            <p>Придумайте новый пароль для входа на сайт.</p>
            <form className="reset-form" onSubmit={handleSubmit}>
              {state.status === "error" && <div className="reset-error">{state.message}</div>}
              <div>
                <label htmlFor="reset-password">Новый пароль</label>
                <input
                  id="reset-password"
                  className="reset-input"
                  type={showPass ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder={`Минимум ${PASSWORD_MIN_LENGTH} символов`}
                  value={form.password}
                  onChange={(event) => setForm((f) => ({ ...f, password: event.target.value }))}
                  required
                />
                <div className={`reset-hint${ruleError ? " error" : ""}`}>
                  {ruleError || `Не короче ${PASSWORD_MIN_LENGTH} символов.`}
                </div>
              </div>
              <div>
                <label htmlFor="reset-repeat">Повторите пароль</label>
                <input
                  id="reset-repeat"
                  className="reset-input"
                  type={showPass ? "text" : "password"}
                  autoComplete="new-password"
                  value={form.repeat}
                  onChange={(event) => setForm((f) => ({ ...f, repeat: event.target.value }))}
                  required
                />
                {mismatch && <div className="reset-hint error">{mismatch}</div>}
              </div>
              <label className="reset-show">
                <input type="checkbox" checked={showPass} onChange={(event) => setShowPass(event.target.checked)} />
                Показать пароли
              </label>
              <button className="reset-btn" disabled={!canSubmit}>
                {state.status === "saving" ? "Сохраняем..." : "Сохранить пароль"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
