/*
 * CONFIG.JS — The app's settings in one place.
 *
 * Change a value here instead of searching through many files.
 * This file does not fetch data or change the page. It only stores settings.
 */

// Step 1: The official API address. An endpoint is added after this address.
// Official docs: https://github.com/fedeperin/potterapi
// Note: "pottherapy" is a typo and returns 404; the working API is "potterapi".
// The PotterAPI README (Dec 2026) says the newer Vercel deployment is down
// (it answers 402 DEPLOYMENT_DISABLED) and points to this older server instead.
export const BASE_URL = "https://potterapi.onrender.com";

// Step 2: Languages shown in the language menu, with their native names.
export const LANGUAGES = ["en", "es", "fr", "it", "pt", "uk", "id"];

export const LANGUAGE_LABELS = {
  en: "English",
  es: "Español",
  fr: "Français",
  it: "Italiano",
  pt: "Português",
  uk: "Українська",
  id: "Bahasa Indonesia",
};

// Important: the API does NOT provide Indonesian content.
// Indonesian interface labels are available, but API content falls back to English.
export const API_LANGUAGES = ["en", "es", "fr", "it", "pt", "uk"];
export const DEFAULT_LANGUAGE = "en";

// The four kinds of data supported by both the API and our HTML templates.
export const CATEGORIES = ["characters", "books", "houses", "spells"];

// Each category uses a different property for its main title.
// For example: character.fullName, but book.title.
export const TITLE_FIELDS = {
  characters: "fullName",
  books: "title",
  houses: "house",
  spells: "spell",
};

// ---------------------------------------------------------------------------
// EASY SVG REPLACEMENT
// Put your own SVG files at these paths, or change the paths here only.
// The HTML logo and all house cards/favorite slots read from this one place.
// ---------------------------------------------------------------------------
export const BRAND_LOGO_PATH = "img/brand/logo.png";

// API house indexes: 0 Gryffindor, 1 Hufflepuff, 2 Ravenclaw, 3 Slytherin.
export const HOUSE_IMAGES = [
  "img/houses/gryffindor.svg",
  "img/houses/hufflepuff.svg",
  "img/houses/ravenclaw.svg",
  "img/houses/slytherin.svg",
];

export const MAX_FAVORITES = 4;
export const TEASER_SIZE = 4;
export const DEFAULT_PAGE_SIZE = 12;

// Keep the original storage keys so existing accounts and favorites still work.
// Changing these strings would make previously saved data appear to disappear.
export const STORAGE_KEYS = {
  account: "hp:v2:account",
  session: "hp:v2:session",
  language: "hp:v1:lang",
};

// Password hashing and temporary login lockout settings.
// These protect the local demo, but do NOT turn it into a real online account.
export const AUTH = {
  iterations: 600000,
  minPassword: 8,
  maxPassword: 128,
  maxAttempts: 5,
  firstLockMs: 30000,
  longestLockMs: 300000,
};

// Network settings: wait at most 20 seconds, then try twice more if appropriate.
// 20 seconds gives the free Render server time to wake up after a quiet period.
export const REQUEST_TIMEOUT_MS = 20000;
export const MAX_RETRIES = 2;

/**
 * Choose a language that the content API actually supports.
 * If the API supports the selected language, use it; otherwise use English.
 */
export function getApiLanguage(language) {
  if (API_LANGUAGES.includes(language)) {
    return language;
  }
  return DEFAULT_LANGUAGE;
}
