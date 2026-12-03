import type {Locale} from '../../shared/types';

type TranslationValue = string | number | boolean | null | undefined;

const language: Readonly<{locale: Locale}> = {locale: 'en'};

function formatMessage(message: string, ...values: TranslationValue[]): string {
  if (!values.length) return message;
  return message.replace(/\{(\d+)\}/g, (placeholder, index) =>
    Number(index) < values.length ? String(values[Number(index)] ?? '') : placeholder);
}

export function useTranslation() {
  return formatMessage;
}

export function useLanguage() {
  return language;
}
