import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n/i18n.jsx";
import { validateQuery } from "../features/search.js";

const SEARCH_DEBOUNCE_MS = 350;

/**
 * Search form. Typing waits 350 ms; Submit validates strictly and shows errors.
 * App owns the applied query; this component owns the visible input text and
 * radio choice. ExploreView gives it a new key on category switches, so React
 * remounts it with fresh, empty controls.
 */
export function SearchForm({ onSearch }) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const [scope, setScope] = useState("category");
  const [errorKey, setErrorKey] = useState("");
  const inputRef = useRef(null);
  const timerRef = useRef(0);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  function submitSearch(rawText, rawScope, strict) {
    const check = validateQuery(rawText);
    if (!check.ok) {
      if (strict) setErrorKey(check.errorKey);
      return false;
    }
    setErrorKey("");
    onSearch(check.value, rawScope);
    return true;
  }

  function handleSubmit(event) {
    event.preventDefault();
    clearTimeout(timerRef.current);
    submitSearch(text, scope, true);
  }

  function handleInputChange(event) {
    const value = event.target.value;
    setText(value);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      submitSearch(value, scope, false);
    }, SEARCH_DEBOUNCE_MS);
  }

  function handleScopeChange(event) {
    const value = event.target.value;
    setScope(value);
    clearTimeout(timerRef.current);
    submitSearch(text, value, false);
  }

  function handleClear() {
    clearTimeout(timerRef.current);
    setText("");
    setScope("category");
    setErrorKey("");
    onSearch("", "category");
    inputRef.current?.focus();
  }

  return (
    <form
      id="search-form"
      className="search-form"
      role="search"
      noValidate
      onSubmit={handleSubmit}
    >
      <div className="search-row">
        <div className="search-field">
          <label htmlFor="search-input" className="eyebrow">
            {t("search.label")}
          </label>
          <input
            id="search-input"
            ref={inputRef}
            name="q"
            type="search"
            maxLength={60}
            autoComplete="off"
            className="search-input"
            placeholder={t("search.placeholder")}
            value={text}
            onChange={handleInputChange}
            aria-invalid={errorKey ? "true" : undefined}
          />
        </div>
        <button type="submit" className="btn btn-primary">
          {t("search.submit")}
        </button>
        <button
          type="button"
          id="search-clear"
          className="btn"
          onClick={handleClear}
        >
          {t("search.clear")}
        </button>
      </div>
      <fieldset id="search-scope" className="search-scope">
        <legend className="sr-only">{t("search.scope")}</legend>
        <label className="radio-label">
          <input
            type="radio"
            name="scope"
            value="category"
            checked={scope === "category"}
            onChange={handleScopeChange}
          />
          <span>{t("search.thisCategory")}</span>
        </label>
        <label className="radio-label">
          <input
            type="radio"
            name="scope"
            value="all"
            checked={scope === "all"}
            onChange={handleScopeChange}
          />
          <span>{t("search.allCategories")}</span>
        </label>
      </fieldset>
      <p id="search-error" className="field-error" role="alert" hidden={!errorKey}>
        {errorKey ? t(errorKey) : ""}
      </p>
    </form>
  );
}
