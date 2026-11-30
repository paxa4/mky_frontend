// Требования к паролю — такие же, как на сервере (schemas.py, PASSWORD_MIN_LENGTH).
// Проверка здесь — только подсказка пользователю, настоящая проверка на сервере.
export const PASSWORD_MIN_LENGTH = 8;

// Возвращает текст ошибки или пустую строку, если пароль подходит
export function passwordRuleError(password) {
  if (String(password || "").length < PASSWORD_MIN_LENGTH) {
    return `Пароль должен быть не короче ${PASSWORD_MIN_LENGTH} символов`;
  }
  return "";
}
