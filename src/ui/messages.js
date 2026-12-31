/*
 * MESSAGES — Turn API records and errors into translated text.
 */

import { TITLE_FIELDS } from "../config.js";

// Translate error types into the same friendly messages as the original app.
const ERROR_KEYS = {
  network: "error.network",
  timeout: "error.timeout",
  http: "error.http",
  parse: "error.data",
  data: "error.data",
};

/** Read the correct title property for a category. */
export function getTitle(category, item) {
  if (!item) return "";
  const titleField = TITLE_FIELDS[category];
  return String(item[titleField] ?? "");
}

/** Convert an error object into a translated, user-friendly sentence. */
export function getErrorMessage(error, t) {
  let key = "error.unknown";
  if (error && ERROR_KEYS[error.kind]) key = ERROR_KEYS[error.kind];
  return t(key, { status: error?.status ?? "" });
}
