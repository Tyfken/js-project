import { useState } from "react";
import {
  BRAND_LOGO_PATH,
  LANGUAGES,
  LANGUAGE_LABELS,
  MAX_FAVORITES,
} from "../config.js";
import { useI18n } from "../i18n/i18n.jsx";

/** Header: brand, language selector, and favorites-panel toggle. */
export function Header({
  language,
  onLanguageChange,
  username,
  favoriteCount,
  panelOpen,
  onTogglePanel,
  toggleRef,
}) {
  const { t } = useI18n();
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <div id="brand" className="brand">
          {!logoFailed && (
            <img
              id="brand-logo"
              src={BRAND_LOGO_PATH}
              alt="Wizarding World Explorer"
              className="brand-logo"
              width="180"
              height="48"
              onError={() => setLogoFailed(true)}
            />
          )}
          <div>
            <h1 className="brand-title">{t("app.title")}</h1>
            <p className="tagline">{t("app.tagline")}</p>
          </div>
        </div>
        <div id="header-controls" className="header-controls">
          <div className="language-control">
            <label htmlFor="lang-select" className="eyebrow">
              {t("lang.label")}
            </label>
            <select
              id="lang-select"
              name="lang"
              className="select select-compact"
              value={language}
              onChange={(event) => onLanguageChange(event.target.value)}
            >
              {LANGUAGES.map((code) => (
                <option key={code} value={code} lang={code}>
                  {LANGUAGE_LABELS[code]}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            id="fav-toggle"
            ref={toggleRef}
            className="btn btn-primary"
            aria-expanded={panelOpen}
            aria-controls="favorites-panel"
            onClick={onTogglePanel}
          >
            <svg className="icon icon-small" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M6 3h12v18l-6-4.5L6 21z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
            <span>{username ? t("fav.open") : t("auth.signIn")}</span>
            <span id="fav-badge" className="fav-badge">
              {username ? `${favoriteCount}/${MAX_FAVORITES}` : ""}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

/** Home / Explore tabs. */
export function MainNav({ view, onShowView }) {
  const { t } = useI18n();
  return (
    <nav id="category-nav" className="main-nav" aria-label={t("nav.main")}>
      <ul className="container nav-list">
        <li>
          <button
            type="button"
            data-view="home"
            aria-current={view === "home" ? "page" : undefined}
            className="tab-top"
            onClick={() => onShowView("home")}
          >
            {t("nav.home")}
          </button>
        </li>
        <li>
          <button
            type="button"
            data-view="explore"
            aria-current={view === "explore" ? "page" : undefined}
            className="tab-top"
            onClick={() => onShowView("explore")}
          >
            {t("nav.explore")}
          </button>
        </li>
      </ul>
    </nav>
  );
}

/** Footer with the data source links. */
export function Footer() {
  const { t } = useI18n();
  return (
    <footer id="site-footer" className="site-footer">
      <p className="container footer-inner">
        <span>
          <span>{t("footer.data")}</span>{" "}
          <a href="https://github.com/fedeperin/potterapi" rel="noopener">
            PotterAPI
          </a>
        </span>
        <a
          href="https://vlaurencena.github.io/harry-potter-openapi-swagger-ui/"
          rel="noopener"
        >
          {t("footer.docs")}
        </a>
      </p>
    </footer>
  );
}
