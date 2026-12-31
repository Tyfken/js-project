import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CATEGORIES,
  LANGUAGES,
  DEFAULT_PAGE_SIZE,
  STORAGE_KEYS,
} from "./config.js";
import { getByIndex, getRandom, findItemIndex } from "./api/endpoints.js";
import {
  isFavorite as storedIsFavorite,
  addFavorite,
  removeFavorite,
  replaceFavorite,
} from "./storage/favorites.js";
import { isSignedIn, getCurrentUsername } from "./auth/auth.js";
import { translate, detectLanguage, I18nContext } from "./i18n/i18n.jsx";
import { createEmptyFilters } from "./features/filters.js";
import { getErrorMessage, getTitle } from "./ui/messages.js";
import { useToasts } from "./hooks/useToasts.js";
import { useAccount } from "./hooks/useAccount.js";
import { useHome } from "./hooks/useHome.js";
import { useExplore } from "./hooks/useExplore.js";
import { Header, MainNav, Footer } from "./components/Layout.jsx";
import { HomeView } from "./components/HomeView.jsx";
import { ExploreView } from "./components/ExploreView.jsx";
import { FavoritesPanel } from "./components/FavoritesPanel.jsx";
import { DetailDialog } from "./components/DetailDialog.jsx";
import { SwapDialog } from "./components/SwapDialog.jsx";

// Filter typing updates the inputs at once, but the results wait 200 ms.
const FILTER_DEBOUNCE_MS = 200;

/** Return a copy of all filters with the named fields in one category emptied. */
function clearFilterValues(previous, targetCategory, names) {
  const nextCategory = { ...previous[targetCategory] };
  for (const name of names) {
    nextCategory[name] = typeof nextCategory[name] === "boolean" ? false : "";
  }
  return { ...previous, [targetCategory]: nextCategory };
}

/**
 * APP — The conductor. It owns screen state and decides which actions run,
 * just like main.js did in the vanilla version. Rendering is done by React.
 */
export default function App() {
  /* ---------- Interface language ---------- */
  const [language, setLanguage] = useState(detectLanguage);
  const t = useCallback(
    (key, values) => translate(language, key, values),
    [language],
  );
  const i18nValue = useMemo(() => ({ language, t }), [language, t]);

  /* ---------- Screen state (the old `state` object) ---------- */
  const [view, setView] = useState("home");
  const [category, setCategory] = useState("characters");
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState("category");
  const [sortKey, setSortKey] = useState("");
  const [direction, setDirection] = useState("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  // filters = what the filter inputs show; appliedFilters = what the results use.
  const [filters, setFilters] = useState(createEmptyFilters);
  const [appliedFilters, setAppliedFilters] = useState(createEmptyFilters);
  const [refreshCount, setRefreshCount] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);

  /* ---------- Global UI state ---------- */
  const [panelOpen, setPanelOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [swap, setSwap] = useState(null);
  const nextSwapId = useRef(0);
  const swapResolverRef = useRef(null);
  const randomRequestRef = useRef(0);

  const mainRef = useRef(null);
  const toggleRef = useRef(null);
  const languageRef = useRef(language);
  const filterTimerRef = useRef(0);

  useEffect(() => {
    languageRef.current = language;
    document.documentElement.lang = language;
  }, [language]);

  // Cancel a pending filter refresh when the app closes (or StrictMode remounts).
  useEffect(() => () => clearTimeout(filterTimerRef.current), []);

  /* ---------- Data and accounts ---------- */
  const { toasts, toast } = useToasts();
  const account = useAccount();
  const { username, favorites, isFavorite, refresh: refreshAccount } = account;

  const { teasers, spellOfDay } = useHome({
    active: view === "home",
    language,
    t,
    refreshCount,
    toast,
  });

  const clearStaleFilters = useCallback((targetCategory, names) => {
    clearTimeout(filterTimerRef.current);
    setFilters((previous) =>
      clearFilterValues(previous, targetCategory, names),
    );
    setAppliedFilters((previous) =>
      clearFilterValues(previous, targetCategory, names),
    );
  }, []);

  const explore = useExplore({
    active: view === "explore",
    language,
    t,
    category,
    query,
    scope,
    sortKey,
    direction,
    page,
    pageSize,
    filters: appliedFilters,
    refreshCount,
    toast,
    onClearStaleFilters: clearStaleFilters,
  });

  // The last safety net for an unexpected async error.
  useEffect(() => {
    function handleUnhandled(event) {
      event.preventDefault();
      toast(getErrorMessage(event.reason, t));
    }
    window.addEventListener("unhandledrejection", handleUnhandled);
    return () => window.removeEventListener("unhandledrejection", handleUnhandled);
  }, [toast, t]);

  /* ---------- Navigation ---------- */
  function showView(nextView) {
    if (nextView !== "home" && nextView !== "explore") return;
    if (nextView === view) return;
    setView(nextView);
    mainRef.current?.focus();
  }

  function openCategory(nextCategory) {
    if (!CATEGORIES.includes(nextCategory)) return;
    const previousView = view;
    if (nextCategory === category) {
      showView("explore");
      return;
    }
    clearTimeout(filterTimerRef.current);
    setFilters(createEmptyFilters());
    setAppliedFilters(createEmptyFilters());
    setQuery("");
    setScope("category");
    setSortKey("");
    setDirection("asc");
    setPage(1);
    setResetSignal((signal) => signal + 1);
    setCategory(nextCategory);
    setView("explore");
    if (previousView === "home") mainRef.current?.focus();
  }

  function handleSearch(value, nextScope) {
    if (value === query && nextScope === scope) return;
    setQuery(value);
    setScope(nextScope);
    setPage(1);
  }

  /* ---------- Sorting and pagination ---------- */
  function handleSortKeyChange(value) {
    setSortKey(value);
    setPage(1);
  }

  function handleToggleDirection() {
    setDirection((current) => (current === "asc" ? "desc" : "asc"));
    setPage(1);
  }

  function handlePageSizeChange(size) {
    if (Number.isInteger(size) && size > 0) {
      setPageSize(size);
      setPage(1);
    }
  }

  function handleRetry() {
    setRefreshCount((count) => count + 1);
  }

  /* ---------- Filters ---------- */
  // Called on every input change: update the controls immediately, then wait
  // 200 ms before asking the Explore data pipeline to use the new values.
  function handleFilterInput(targetCategory, nextFilters) {
    setFilters((previous) => ({
      ...previous,
      [targetCategory]: nextFilters,
    }));
    clearTimeout(filterTimerRef.current);
    filterTimerRef.current = setTimeout(() => {
      setAppliedFilters((previous) => ({
        ...previous,
        [targetCategory]: nextFilters,
      }));
      setPage(1);
    }, FILTER_DEBOUNCE_MS);
  }

  function resetFilters() {
    clearTimeout(filterTimerRef.current);
    const empty = createEmptyFilters();
    setFilters(empty);
    setAppliedFilters(empty);
    setPage(1);
  }

  // Removing a chip applies the remaining visible filter values right away.
  function clearFilter(targetCategory, name) {
    clearTimeout(filterTimerRef.current);
    setFilters((previous) =>
      clearFilterValues(previous, targetCategory, [name]),
    );
    setAppliedFilters((previous) =>
      clearFilterValues(previous, targetCategory, [name]),
    );
    setPage(1);
  }

  /* ---------- Language ---------- */
  function handleLanguageChange(nextLanguage) {
    if (!LANGUAGES.includes(nextLanguage)) return;
    try {
      localStorage.setItem(STORAGE_KEYS.language, nextLanguage);
    } catch {
      // The language still works for this visit even if it cannot be remembered.
    }
    setDetail(null);
    randomRequestRef.current++;
    setLanguage(nextLanguage);
    setPage(1);
    refreshAccount();
  }

  /* ---------- Details and random items ---------- */
  function handleDetails(targetCategory, item) {
    setDetail({ category: targetCategory, item });
  }

  function handleCloseDetail() {
    setDetail(null);
  }

  async function showRandom(targetCategory) {
    const requestId = ++randomRequestRef.current;
    const requestLanguage = language;
    try {
      const randomItem = await getRandom(requestLanguage, targetCategory);
      const item = await findItemIndex(
        requestLanguage,
        targetCategory,
        randomItem,
      );
      if (
        requestId !== randomRequestRef.current ||
        requestLanguage !== languageRef.current
      ) {
        return;
      }
      setDetail({ category: targetCategory, item });
    } catch (error) {
      if (requestId === randomRequestRef.current) {
        toast(getErrorMessage(error, t));
      }
    }
  }

  /* ---------- Favorites and account panel ---------- */
  function togglePanel() {
    setPanelOpen((open) => !open);
  }

  function closePanel() {
    setPanelOpen(false);
    toggleRef.current?.focus();
  }

  function confirmSwap(labels, incomingTitle) {
    return new Promise((resolve) => {
      swapResolverRef.current = resolve;
      nextSwapId.current += 1;
      setSwap({
        id: nextSwapId.current,
        labels,
        incomingTitle,
      });
    });
  }

  function finishSwap(slot) {
    const resolve = swapResolverRef.current;
    swapResolverRef.current = null;
    setSwap(null);
    if (resolve) resolve(slot);
  }

  async function swapFavorite(targetCategory, item, index) {
    const requestLanguage = language;
    const requestUsername = getCurrentUsername();
    const savedFavorites = favorites.slice();
    const labels = [];

    for (const favorite of savedFavorites) {
      let savedItem = null;
      try {
        savedItem = await getByIndex(
          requestLanguage,
          favorite.category,
          favorite.index,
        );
      } catch {
        // Keep the swap dialog usable even if one API request fails.
      }
      const title = savedItem
        ? getTitle(favorite.category, savedItem)
        : `#${favorite.index}`;
      labels.push(
        `${translate(requestLanguage, `nav.${favorite.category}`)}: ${title}`,
      );
    }

    // Do not open an outdated dialog after sign-out or a language change.
    if (
      !isSignedIn() ||
      requestUsername !== getCurrentUsername() ||
      requestLanguage !== languageRef.current
    ) {
      return;
    }

    const slot = await confirmSwap(labels, getTitle(targetCategory, item));
    if (slot === null) return;
    if (!isSignedIn()) {
      toast(translate(languageRef.current, "auth.needSignIn"));
      return;
    }
    if (replaceFavorite(slot, targetCategory, index)) {
      toast(translate(languageRef.current, "fav.replaced"));
    } else {
      toast(translate(languageRef.current, "fav.storageError"));
    }
  }

  async function toggleFavorite(targetCategory, item) {
    if (!isSignedIn()) {
      setDetail(null);
      setPanelOpen(true);
      toast(t("auth.needSignIn"));
      return;
    }
    const index = Number(item.index);
    if (storedIsFavorite(targetCategory, index)) {
      if (removeFavorite(targetCategory, index)) toast(t("fav.removed"));
      else toast(t("fav.storageError"));
    } else {
      const result = addFavorite(targetCategory, index);
      if (result === "error") toast(t("fav.storageError"));
      else if (result === "full") await swapFavorite(targetCategory, item, index);
      else if (result === "signedout") {
        setPanelOpen(true);
        toast(t("auth.needSignIn"));
      } else if (result === "added") toast(t("fav.added"));
    }
    refreshAccount();
  }

  /* ---------- Render ---------- */
  const exploreOptions = explore.optionsFor === category ? explore.options : {};
  const detailSaved = detail
    ? isFavorite(detail.category, detail.item.index)
    : false;

  return (
    <I18nContext.Provider value={i18nValue}>
      <a href="#main" className="skip-link">
        {t("a11y.skip")}
      </a>
      <Header
        language={language}
        onLanguageChange={handleLanguageChange}
        username={username}
        favoriteCount={favorites.length}
        panelOpen={panelOpen}
        onTogglePanel={togglePanel}
        toggleRef={toggleRef}
      />
      <MainNav view={view} onShowView={showView} />
      <main
        id="main"
        className="container main-content"
        tabIndex={-1}
        ref={mainRef}
      >
        <HomeView
          hidden={view !== "home"}
          teasers={teasers}
          spellOfDay={spellOfDay}
          onOpenCategory={openCategory}
          onShowRandom={showRandom}
          onDetails={handleDetails}
          onToggleFavorite={toggleFavorite}
          isFavorite={isFavorite}
        />
        <ExploreView
          hidden={view !== "explore"}
          category={category}
          onOpenCategory={openCategory}
          explore={explore}
          options={exploreOptions}
          filtersForCategory={filters[category]}
          onApplyFilters={handleFilterInput}
          onResetFilters={resetFilters}
          onClearFilter={clearFilter}
          onSearch={handleSearch}
          resetSignal={resetSignal}
          sortKey={sortKey}
          direction={direction}
          pageSize={pageSize}
          onSortKeyChange={handleSortKeyChange}
          onToggleDirection={handleToggleDirection}
          onPageSizeChange={handlePageSizeChange}
          onPageChange={setPage}
          onRetry={handleRetry}
          onDetails={handleDetails}
          onToggleFavorite={toggleFavorite}
          isFavorite={isFavorite}
        />
      </main>
      {/* DetailDialog comes before FavoritesPanel so that, when signing in from
          the dialog, the dialog closes (restoring focus) before the panel
          focuses its username field. */}
      <DetailDialog
        detail={detail}
        onClose={handleCloseDetail}
        saved={detailSaved}
        onToggleFavorite={toggleFavorite}
      />
      <FavoritesPanel
        open={panelOpen}
        onClose={closePanel}
        username={username}
        accountExists={account.accountExists}
        favorites={favorites}
        refresh={refreshAccount}
        onToast={toast}
      />
      {swap && (
        <SwapDialog
          key={swap.id}
          labels={swap.labels}
          incomingTitle={swap.incomingTitle}
          onCancel={() => finishSwap(null)}
          onConfirm={(slot) => finishSwap(slot)}
        />
      )}
      <div
        id="toast-region"
        className="toast-region"
        role="status"
        aria-live="polite"
      >
        {toasts.map((note) => (
          <p key={note.id} className="toast">
            {note.message}
          </p>
        ))}
      </div>
      <Footer />
    </I18nContext.Provider>
  );
}
