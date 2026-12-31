/*
 * I18N — Interface translations for the React app.
 *
 * translate(language, key, values) is a pure function.
 * The current language and t(key, values) reach components through I18nContext.
 */

import { createContext, useContext } from "react";
import { DICTIONARIES } from "./dictionaries.js";
import {
  LANGUAGES,
  DEFAULT_LANGUAGE,
  STORAGE_KEYS,
} from "../config.js";

/** Find a translation. Missing phrases fall back to English, then to the key. */
export function translate(language, key, values = {}) {
  const languageDictionary = DICTIONARIES[language] ?? DICTIONARIES[DEFAULT_LANGUAGE];
  let text = languageDictionary[key];
  if (text === undefined) text = DICTIONARIES.en[key];
  if (text === undefined) text = key;

  // Replace only named placeholders such as {name}; never insert HTML.
  for (const name of Object.keys(values)) {
    text = text.replaceAll(`{${name}}`, String(values[name]));
  }
  return text;
}

/** Choose a saved language, then the browser language, then English. */
export function detectLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.language);
    if (LANGUAGES.includes(saved)) return saved;
  } catch {
    // Storage can be blocked in private browsing; continue with a sensible default.
  }
  const browserLanguage = navigator.language
    ? navigator.language.slice(0, 2)
    : "";
  if (LANGUAGES.includes(browserLanguage)) return browserLanguage;
  return DEFAULT_LANGUAGE;
}

export const I18nContext = createContext({
  language: DEFAULT_LANGUAGE,
  t: (key, values) => translate(DEFAULT_LANGUAGE, key, values),
});

export function useI18n() {
  return useContext(I18nContext);
}
