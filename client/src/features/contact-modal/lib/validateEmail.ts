import { EMAIL_MAX_LENGTH, EMAIL_PATTERN } from "../model/constants";

/**
 * Проверяет корректность email-адреса:
 * длина до 254 символов, нет двойных точек, валидный домен с TLD от 2 букв.
 */
export function isValidEmail(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > EMAIL_MAX_LENGTH) {
    return false;
  }
  if (trimmed.includes("..")) {
    return false;
  }
  return EMAIL_PATTERN.test(trimmed);
}
