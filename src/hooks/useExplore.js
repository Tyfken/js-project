import { useEffect, useState } from "react";
import { CATEGORIES } from "../config.js";
import { getAll, getPage, search } from "../api/endpoints.js";
import { matchToFullRecords } from "../features/search.js";
import { SORT_OPTIONS, sortItems } from "../features/sort.js";
import {
  getFilterOptions,
  getStaleSelectNames,
  getActiveFilters,
  describeFilters,
  applyFilters,
} from "../features/filters.js";
import { getErrorMessage } from "../ui/messages.js";

const INITIAL_STATE = {
  loading: true,
  error: "",
  items: [],
  totalCount: 0,
  totalPages: 1,
  currentPage: 1,
  global: null,
  empty: false,
  options: {},
  optionsFor: "",
  activeFilters: {},
  filterDescriptions: [],
};

/**
 * Explore screen pipeline:
 * search -> filter -> sort -> paginate -> cards.
 * A cancelled flag makes sure an older API response never overwrites a newer screen.
 */
export function useExplore({
  active,
  language,
  t,
  category,
  query,
  scope,
  sortKey,
  direction,
  page,
  pageSize,
  filters,
  refreshCount,
  toast,
  onClearStaleFilters,
}) {
  const [state, setState] = useState(INITIAL_STATE);

  useEffect(() => {
    if (!active) return undefined;
    let cancelled = false;

    async function searchOneCategory(targetCategory) {
      try {
        const allItems = await getAll(language, targetCategory);
        const hits = await search(language, targetCategory, query);
        const items = matchToFullRecords(targetCategory, hits, allItems);
        return { ok: true, category: targetCategory, items };
      } catch (error) {
        return { ok: false, error };
      }
    }

    async function run() {
      // Starting a new request clears old errors and shows loading placeholders.
      setState((previous) => ({
        ...previous,
        loading: true,
        error: "",
        empty: false,
        global: null,
      }));

      // Global search: one grouped section per category that has matches.
      if (query !== "" && scope === "all") {
        const searchResults = await Promise.all(
          CATEGORIES.map((targetCategory) =>
            searchOneCategory(targetCategory),
          ),
        );
        if (cancelled) return;

        const sections = [];
        let totalCount = 0;
        let failedCount = 0;
        let firstError = null;
        for (const result of searchResults) {
          if (!result.ok) {
            failedCount++;
            if (firstError === null) firstError = result.error;
            continue;
          }
          if (result.items.length === 0) continue;
          totalCount += result.items.length;
          sections.push({
            category: result.category,
            items: result.items,
          });
        }

        const allFailed = failedCount === searchResults.length;
        setState((previous) => ({
          ...previous,
          loading: false,
          error: allFailed ? getErrorMessage(firstError, t) : "",
          items: [],
          totalCount,
          totalPages: 1,
          currentPage: 1,
          global: { sections },
          empty: !allFailed && totalCount === 0,
        }));
        if (failedCount > 0 && !allFailed) toast(t("search.failedSome"));
        return;
      }

      try {
        // Step 1: download the complete category. Houses are also needed for character filters.
        const allItems = await getAll(language, category);
        let houseList = [];
        if (category === "characters") {
          houseList = await getAll(language, "houses");
        }
        if (category === "houses") houseList = allItems;
        if (cancelled) return;

        // Step 2: build filter choices from ALL items, then read the active filters.
        const options = getFilterOptions(category, allItems, houseList);
        const staleNames = getStaleSelectNames(
          category,
          filters[category],
          options,
        );
        if (staleNames.length > 0) onClearStaleFilters(category, staleNames);

        const activeFilters = getActiveFilters(
          category,
          filters[category],
          options,
        );
        const hasActiveFilters = Object.keys(activeFilters).length > 0;
        const resolvedSortKey = SORT_OPTIONS[category].some(
          (option) => option.key === sortKey,
        )
          ? sortKey
          : SORT_OPTIONS[category][0].key;

        const filterDescriptions = describeFilters(
          category,
          activeFilters,
          options,
          t,
        );

        // Step 3: choose how to get the current page.
        // Without search, filters and with "API order", use the API's max + page.
        const useServerPagination =
          query === "" && !hasActiveFilters && resolvedSortKey === "api";

        let pageItems = [];
        let totalCount = 0;
        let totalPages = 1;
        let currentPage = 1;

        if (useServerPagination) {
          totalCount = allItems.length;
          totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
          currentPage = Math.min(page, totalPages);
          pageItems = await getPage(language, category, pageSize, currentPage);
          if (cancelled) return;
        } else {
          // Step 3a: optional server search, then match hits to full records.
          let baseItems = allItems;
          if (query !== "") {
            const hits = await search(language, category, query);
            baseItems = matchToFullRecords(category, hits, allItems);
            if (cancelled) return;
          }

          // Step 3b: every active filter rule must pass.
          const filteredItems = applyFilters(
            category,
            baseItems,
            activeFilters,
            houseList,
          );

          // Step 3c: sort a copy, so the original API order remains available.
          const sortedItems = sortItems(
            category,
            filteredItems,
            resolvedSortKey,
            direction,
            language,
          );

          // Step 3d: calculate a safe page number and copy this page's items.
          totalCount = sortedItems.length;
          totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
          currentPage = Math.min(page, totalPages);
          const firstPosition = (currentPage - 1) * pageSize;
          pageItems = sortedItems.slice(
            firstPosition,
            firstPosition + pageSize,
          );
        }

        // Step 4: hand the finished data to React.
        setState((previous) => ({
          ...previous,
          loading: false,
          error: "",
          items: pageItems,
          totalCount,
          totalPages,
          currentPage,
          global: null,
          empty: totalCount === 0,
          options,
          optionsFor: category,
          activeFilters,
          filterDescriptions,
        }));
      } catch (error) {
        if (cancelled) return;
        setState((previous) => ({
          ...previous,
          loading: false,
          error: getErrorMessage(error, t),
          items: [],
          totalCount: 0,
          totalPages: 1,
          currentPage: 1,
          global: null,
          empty: false,
        }));
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [
    active,
    language,
    t,
    category,
    query,
    scope,
    sortKey,
    direction,
    page,
    pageSize,
    filters,
    refreshCount,
    toast,
    onClearStaleFilters,
  ]);

  return state;
}
