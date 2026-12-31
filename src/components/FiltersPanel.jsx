import { useState } from "react";
import { useI18n } from "../i18n/i18n.jsx";
import {
  FILTER_LEGEND_KEYS,
  WORD_OPTIONS,
  getInvalidFilterNames,
} from "../features/filters.js";

/**
 * Filter panel: every input is controlled by App's current filter values.
 * Typing calls onApply right away; App waits 200 ms before refreshing the
 * results, so the controls stay responsive while the table does not flicker.
 */
export function FiltersPanel({
  category,
  categoryFilters,
  options,
  filterDescriptions,
  hidden,
  onApply,
  onReset,
  onClearFilter,
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(
    () => !window.matchMedia("(max-width: 1023px)").matches,
  );

  const invalidNames = getInvalidFilterNames(category, categoryFilters);

  function update(name, value) {
    onApply(category, { ...categoryFilters, [name]: value });
  }

  function selectValue(name) {
    const choices = name === "words" ? WORD_OPTIONS : (options?.[name] ?? []);
    const value = String(categoryFilters[name] ?? "");
    return choices.some((choice) => String(choice.value) === value)
      ? value
      : "";
  }

  function renderOptions(name) {
    const choices = name === "words" ? WORD_OPTIONS : (options?.[name] ?? []);
    return choices.map((choice) => (
      <option key={choice.value} value={choice.value}>
        {choice.label}
      </option>
    ));
  }

  function invalidAttr(name) {
    return invalidNames.has(name) ? "true" : undefined;
  }

  return (
    <details
      id="filters"
      className="filters-panel"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      hidden={hidden}
    >
      <summary>{t("filter.title")}</summary>
      <form
        id="filter-form"
        className="filter-form"
        onSubmit={(event) => event.preventDefault()}
      >
        <fieldset data-for-category={category} className="filter-group">
          <legend className="filter-legend">
            {t(FILTER_LEGEND_KEYS[category])}
          </legend>

          {category === "characters" && (
            <>
              <div>
                <label htmlFor="f-house" className="eyebrow field-label">
                  {t("filter.house")}
                </label>
                <select
                  id="f-house"
                  name="house"
                  className="select"
                  value={selectValue("house")}
                  onChange={(event) => update("house", event.target.value)}
                >
                  <option value="">{t("filter.all")}</option>
                  {renderOptions("house")}
                </select>
              </div>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  name="hasActor"
                  checked={Boolean(categoryFilters.hasActor)}
                  onChange={(event) => update("hasActor", event.target.checked)}
                />
                <span>{t("filter.hasActor")}</span>
              </label>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  name="hasChildren"
                  checked={Boolean(categoryFilters.hasChildren)}
                  onChange={(event) =>
                    update("hasChildren", event.target.checked)
                  }
                />
                <span>{t("filter.hasChildren")}</span>
              </label>
              <div>
                <label htmlFor="f-decade" className="eyebrow field-label">
                  {t("filter.decade")}
                </label>
                <select
                  id="f-decade"
                  name="decade"
                  className="select"
                  value={selectValue("decade")}
                  onChange={(event) => update("decade", event.target.value)}
                >
                  <option value="">{t("filter.all")}</option>
                  {renderOptions("decade")}
                </select>
              </div>
              <div>
                <label htmlFor="f-char-initial" className="eyebrow field-label">
                  {t("filter.initial")}
                </label>
                <select
                  id="f-char-initial"
                  name="initial"
                  className="select"
                  value={selectValue("initial")}
                  onChange={(event) => update("initial", event.target.value)}
                >
                  <option value="">{t("filter.all")}</option>
                  {renderOptions("initial")}
                </select>
              </div>
            </>
          )}

          {category === "books" && (
            <div className="filter-number-grid">
              <div>
                <label htmlFor="f-year-min" className="eyebrow field-label">
                  {t("filter.yearFrom")}
                </label>
                <input
                  id="f-year-min"
                  name="yearMin"
                  type="number"
                  min="1900"
                  max="2100"
                  inputMode="numeric"
                  className="input"
                  value={categoryFilters.yearMin}
                  aria-invalid={invalidAttr("yearMin")}
                  onChange={(event) => update("yearMin", event.target.value)}
                />
              </div>
              <div>
                <label htmlFor="f-year-max" className="eyebrow field-label">
                  {t("filter.yearTo")}
                </label>
                <input
                  id="f-year-max"
                  name="yearMax"
                  type="number"
                  min="1900"
                  max="2100"
                  inputMode="numeric"
                  className="input"
                  value={categoryFilters.yearMax}
                  aria-invalid={invalidAttr("yearMax")}
                  onChange={(event) => update("yearMax", event.target.value)}
                />
              </div>
              <div>
                <label htmlFor="f-pages-min" className="eyebrow field-label">
                  {t("filter.pagesMin")}
                </label>
                <input
                  id="f-pages-min"
                  name="pagesMin"
                  type="number"
                  min="1"
                  inputMode="numeric"
                  className="input"
                  value={categoryFilters.pagesMin}
                  aria-invalid={invalidAttr("pagesMin")}
                  onChange={(event) => update("pagesMin", event.target.value)}
                />
              </div>
              <div>
                <label htmlFor="f-pages-max" className="eyebrow field-label">
                  {t("filter.pagesMax")}
                </label>
                <input
                  id="f-pages-max"
                  name="pagesMax"
                  type="number"
                  min="1"
                  inputMode="numeric"
                  className="input"
                  value={categoryFilters.pagesMax}
                  aria-invalid={invalidAttr("pagesMax")}
                  onChange={(event) => update("pagesMax", event.target.value)}
                />
              </div>
            </div>
          )}

          {category === "houses" && (
            <>
              <div>
                <label htmlFor="f-animal" className="eyebrow field-label">
                  {t("filter.animal")}
                </label>
                <select
                  id="f-animal"
                  name="animal"
                  className="select"
                  value={selectValue("animal")}
                  onChange={(event) => update("animal", event.target.value)}
                >
                  <option value="">{t("filter.all")}</option>
                  {renderOptions("animal")}
                </select>
              </div>
              <div>
                <label htmlFor="f-color" className="eyebrow field-label">
                  {t("filter.color")}
                </label>
                <select
                  id="f-color"
                  name="color"
                  className="select"
                  value={selectValue("color")}
                  onChange={(event) => update("color", event.target.value)}
                >
                  <option value="">{t("filter.all")}</option>
                  {renderOptions("color")}
                </select>
              </div>
            </>
          )}

          {category === "spells" && (
            <>
              <div>
                <label htmlFor="f-spell-initial" className="eyebrow field-label">
                  {t("filter.initial")}
                </label>
                <select
                  id="f-spell-initial"
                  name="initial"
                  className="select"
                  value={selectValue("initial")}
                  onChange={(event) => update("initial", event.target.value)}
                >
                  <option value="">{t("filter.all")}</option>
                  {renderOptions("initial")}
                </select>
              </div>
              <div>
                <label htmlFor="f-keyword" className="eyebrow field-label">
                  {t("filter.keyword")}
                </label>
                <input
                  id="f-keyword"
                  name="keyword"
                  type="text"
                  maxLength={40}
                  autoComplete="off"
                  className="input"
                  value={categoryFilters.keyword}
                  onChange={(event) => update("keyword", event.target.value)}
                />
              </div>
              <div>
                <label htmlFor="f-words" className="eyebrow field-label">
                  {t("filter.words")}
                </label>
                <select
                  id="f-words"
                  name="words"
                  className="select"
                  value={selectValue("words")}
                  onChange={(event) => update("words", event.target.value)}
                >
                  <option value="">{t("filter.all")}</option>
                  {renderOptions("words")}
                </select>
              </div>
            </>
          )}
        </fieldset>

        <button
          type="button"
          id="filters-reset"
          className="btn-link"
          onClick={onReset}
        >
          {t("filter.reset")}
        </button>
      </form>

      <ul
        id="active-filters"
        className="active-filters"
        aria-label={t("filter.active")}
      >
        {filterDescriptions.map((description) => (
          <li key={description.name}>
            <button
              type="button"
              className="filter-chip"
              aria-label={`${t("filter.remove")}: ${description.label}`}
              onClick={() => onClearFilter(category, description.name)}
            >
              <span>{description.label}</span>
              <span aria-hidden="true">×</span>
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
