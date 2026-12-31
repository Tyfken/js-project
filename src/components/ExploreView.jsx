import { CATEGORIES } from "../config.js";
import { SORT_OPTIONS } from "../features/sort.js";
import { useI18n } from "../i18n/i18n.jsx";
import { Card, SkeletonCard } from "./Card.jsx";
import { SearchForm } from "./SearchForm.jsx";
import { FiltersPanel } from "./FiltersPanel.jsx";

/**
 * Explore screen: category tabs, search, filters, sorting, results and pagination.
 * All data comes from the useExplore hook through the `explore` prop.
 */
export function ExploreView({
  hidden,
  category,
  onOpenCategory,
  explore,
  options,
  filtersForCategory,
  onApplyFilters,
  onResetFilters,
  onClearFilter,
  onSearch,
  resetSignal,
  sortKey,
  direction,
  pageSize,
  onSortKeyChange,
  onToggleDirection,
  onPageSizeChange,
  onPageChange,
  onRetry,
  onDetails,
  onToggleFavorite,
  isFavorite,
}) {
  const { t } = useI18n();
  const {
    loading,
    error,
    items,
    totalCount,
    totalPages,
    currentPage,
    global,
    empty,
    filterDescriptions,
  } = explore;

  const globalActive = global !== null;
  const sortOptions = SORT_OPTIONS[category];
  const resolvedSortKey = sortOptions.some((option) => option.key === sortKey)
    ? sortKey
    : sortOptions[0].key;
  // While loading a new screen, keep the count blank (same as the old app).
  const countText =
    !loading && (totalCount > 0 || empty)
      ? t("results.count", { n: totalCount })
      : "";
  const pagerHidden = loading || globalActive || totalPages <= 1;

  return (
    <section id="view-browse" aria-labelledby="browse-title" hidden={hidden}>
      <h2 id="browse-title" className="browse-title">
        {t("nav.explore")}
      </h2>
      <nav
        id="category-tabs"
        className="category-tabs"
        aria-label={t("nav.label")}
      >
        <ul className="tab-list">
          {CATEGORIES.map((tabCategory) => (
            <li key={tabCategory}>
              <button
                type="button"
                data-category={tabCategory}
                className="tab-folder"
                aria-current={category === tabCategory ? "true" : undefined}
                onClick={() => onOpenCategory(tabCategory)}
              >
                {t(`nav.${tabCategory}`)}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <SearchForm key={resetSignal} onSearch={onSearch} />

      <div className="browse-layout">
        <FiltersPanel
          category={category}
          categoryFilters={filtersForCategory}
          options={options}
          filterDescriptions={filterDescriptions}
          hidden={globalActive}
          onApply={onApplyFilters}
          onReset={onResetFilters}
          onClearFilter={onClearFilter}
        />

        <div className="results-column">
          <div className="results-toolbar">
            <p id="results-count" className="eyebrow" role="status">
              {countText}
            </p>
            <div id="sort-bar" className="sort-bar">
              <label htmlFor="sort-select" className="eyebrow">
                {t("sort.label")}
              </label>
              <select
                id="sort-select"
                name="sort"
                className="select select-compact"
                value={resolvedSortKey}
                onChange={(event) => onSortKeyChange(event.target.value)}
              >
                {sortOptions.map((option) => (
                  <option key={option.key} value={option.key}>
                    {t(option.labelKey)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                id="sort-dir"
                className="btn btn-compact descending-toggle"
                aria-pressed={direction === "desc"}
                onClick={onToggleDirection}
              >
                {t("sort.descending")}
              </button>
              <label htmlFor="page-size" className="eyebrow">
                {t("pager.perPage")}
              </label>
              <select
                id="page-size"
                name="max"
                className="select select-compact"
                value={String(pageSize)}
                onChange={(event) =>
                  onPageSizeChange(Number(event.target.value))
                }
              >
                <option value="8">8</option>
                <option value="12">12</option>
                <option value="24">24</option>
              </select>
            </div>
          </div>

          <div
            id="error-panel"
            className="error-panel"
            role="alert"
            hidden={!error}
          >
            <h3>{t("error.title")}</h3>
            <p id="error-message">{error}</p>
            <button
              type="button"
              id="retry-btn"
              className="btn"
              onClick={onRetry}
            >
              {t("error.retry")}
            </button>
          </div>

          <div id="empty-state" className="empty-state" hidden={!empty}>
            <h3>{t("empty.title")}</h3>
            <p>{t("empty.body")}</p>
            <button
              type="button"
              id="empty-reset"
              className="btn"
              onClick={onResetFilters}
            >
              {t("filter.reset")}
            </button>
          </div>

          <ul
            id="results"
            className="results-grid"
            data-category={category}
            aria-busy={loading}
            hidden={globalActive}
          >
            {loading &&
              Array.from({ length: pageSize }, (_, position) => (
                <SkeletonCard key={position} />
              ))}
            {!loading &&
              !error &&
              !globalActive &&
              items.map((item) => (
                <Card
                  key={`${category}-${item.index}`}
                  category={category}
                  item={item}
                  saved={isFavorite(category, item.index)}
                  onDetails={onDetails}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
          </ul>

          <div
            id="global-results"
            className="global-results"
            aria-busy={loading}
            hidden={!globalActive}
          >
            {globalActive &&
              global.sections.map((section) => (
                <section key={section.category} className="global-section">
                  <h3 className="global-heading">
                    {t(`nav.${section.category}`)}
                  </h3>
                  <ul className="global-grid">
                    {section.items.map((item) => (
                      <Card
                        key={`${section.category}-${item.index}`}
                        category={section.category}
                        item={item}
                        saved={isFavorite(section.category, item.index)}
                        onDetails={onDetails}
                        onToggleFavorite={onToggleFavorite}
                      />
                    ))}
                  </ul>
                </section>
              ))}
          </div>

          <nav
            id="pager"
            className="pager"
            aria-label={t("pager.label")}
            hidden={pagerHidden}
          >
            <button
              type="button"
              id="page-prev"
              className="btn"
              disabled={currentPage <= 1}
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            >
              {t("pager.prev")}
            </button>
            <span id="page-info" className="eyebrow">
              {t("pager.info", { page: currentPage, pages: totalPages })}
            </span>
            <button
              type="button"
              id="page-next"
              className="btn"
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange(currentPage + 1)}
            >
              {t("pager.next")}
            </button>
          </nav>
        </div>
      </div>
    </section>
  );
}
