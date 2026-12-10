// Учётные данные тестовых аккаунтов (их создаёт бэкенд при ENABLE_DEV_TEST_USERS=true).
// ТОЛЬКО для локальной разработки: файл подключается из auth.js за проверкой
// import.meta.env.DEV и не должен попадать в рабочую сборку
// (это проверяет scripts/no-test-passwords-in-build.test.mjs).

export const TEST_CREDENTIALS = [
  { role: "user", label: "Пользователь", email: "user@mky.test", password: "user123" },
  { role: "methodist", label: "Методист", email: "methodist@mky.test", password: "methodist123" },
  { role: "operator", label: "Психолог", email: "operator@mky.test", password: "operator123" },
  { role: "admin", label: "Администратор", email: "admin@mky.test", password: "admin123" },
  { role: "domu_editor", label: "Редактор Дома учителя", email: "domu@mky.test", password: "domu123" },
];

export function findDevTestRole(email, password) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const credentials = TEST_CREDENTIALS.find((item) => item.email === normalizedEmail);
  return credentials && credentials.password === password ? credentials.role : null;
}
