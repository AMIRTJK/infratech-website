const TJ_COUNTRY_CODE = "992";
const TJ_LOCAL_MAX_DIGITS = 9;

/**
 * Форматирует ввод в телефонный номер Таджикистана: `+992 XX XXX XX XX`.
 * Возвращает пустую строку, если локальных цифр нет (чтобы поле легко очищалось).
 */
export const formatTajikPhone = (raw: string): string => {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, "");

  if (digits.length === 0) {
    return "";
  }

  // Пользователь стёр часть префикса `+992` (например, осталось `+99` или `+9`).
  if (trimmed.startsWith("+") && digits.length <= TJ_COUNTRY_CODE.length && TJ_COUNTRY_CODE.startsWith(digits)) {
    return "";
  }

  const hasCountryPrefix =
    trimmed.startsWith(`+${TJ_COUNTRY_CODE}`) || digits.startsWith(TJ_COUNTRY_CODE);
  const local = (hasCountryPrefix ? digits.slice(TJ_COUNTRY_CODE.length) : digits).slice(
    0,
    TJ_LOCAL_MAX_DIGITS
  );

  if (local.length === 0) {
    return "";
  }

  const parts = [
    local.slice(0, 2),
    local.slice(2, 5),
    local.slice(5, 7),
    local.slice(7, 9),
  ].filter(Boolean);

  return `+${TJ_COUNTRY_CODE} ${parts.join(" ")}`;
};
