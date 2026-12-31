import { useEffect, useRef, useState } from "react";
import { MAX_FAVORITES, HOUSE_IMAGES } from "../config.js";
import { useI18n } from "../i18n/i18n.jsx";
import { getByIndex } from "../api/endpoints.js";
import {
  register,
  login,
  logout,
  deleteAccount,
  getCurrentUsername,
} from "../auth/auth.js";
import { removeFavorite, clearFavorites } from "../storage/favorites.js";
import { getTitle } from "../ui/messages.js";
import { SmartImage } from "./Card.jsx";

const SLOT_POSITIONS = [0, 1, 2, 3];

/** Side panel: register/sign-in form OR account greeting and four favorite slots. */
export function FavoritesPanel({
  open,
  onClose,
  username,
  accountExists,
  favorites,
  refresh,
  onToast,
}) {
  const { t, language } = useI18n();
  const usernameRef = useRef(null);

  // Auth form fields and messages.
  const [usernameInput, setUsernameInput] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [remember, setRemember] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [authBusy, setAuthBusy] = useState(false);
  const busyRef = useRef(false);

  const creating = !accountExists;
  const favoritesKey = favorites
    .map((favorite) => `${favorite.category}:${favorite.index}`)
    .join(",");
  const targetKey = username ? favoritesKey : "";

  // Cached slot details are only valid for the favorites/language they were loaded for.
  const [slotData, setSlotData] = useState({ key: "", items: [] });
  const slotItems = slotData.key === targetKey ? slotData.items : [];

  // Focus the username field when the panel opens for a signed-out visitor.
  useEffect(() => {
    if (open && !username) usernameRef.current?.focus();
  }, [open, username]);

  // Load readable titles and thumbnails for the saved favorite references.
  useEffect(() => {
    if (targetKey === "") return undefined;
    let cancelled = false;

    async function loadSlotItems() {
      const references = targetKey.split(",").map((part) => {
        const [category, index] = part.split(":");
        return { category, index: Number(index) };
      });
      const loadedItems = [];
      for (const favorite of references) {
        let item = null;
        try {
          item = await getByIndex(language, favorite.category, favorite.index);
        } catch {
          // A failed lookup shows the category and #index instead.
        }
        if (cancelled) return;
        loadedItems.push(item);
      }
      if (!cancelled) setSlotData({ key: targetKey, items: loadedItems });
    }

    loadSlotItems();
    return () => {
      cancelled = true;
    };
  }, [targetKey, language]);

  async function handleAuthSubmit(event) {
    event.preventDefault();
    if (busyRef.current) return;
    busyRef.current = true;
    setAuthBusy(true);
    try {
      const credentials = {
        username: usernameInput,
        password,
        confirm,
        remember,
      };
      const result = creating
        ? await register(credentials)
        : await login(credentials);

      if (!result.ok) {
        setAuthError({ key: result.errorKey, values: result.values ?? {} });
        return;
      }
      setUsernameInput("");
      setPassword("");
      setConfirm("");
      setRemember(false);
      setAuthError(null);
      onToast(
        t(creating ? "auth.created" : "auth.welcome", {
          name: getCurrentUsername(),
        }),
      );
      refresh();
    } catch {
      setAuthError({ key: "error.unknown", values: {} });
    } finally {
      busyRef.current = false;
      setAuthBusy(false);
    }
  }

  function handleResetAccount() {
    if (!window.confirm(t("auth.resetConfirm"))) return;
    if (deleteAccount()) onToast(t("auth.resetDone"));
    else onToast(t("fav.storageError"));
    setAuthError(null);
    refresh();
  }

  function handleSignOut() {
    logout();
    onToast(t("auth.signedOut"));
    refresh();
  }

  function handleDeleteAccount() {
    if (!window.confirm(t("auth.deleteConfirm"))) return;
    if (deleteAccount()) onToast(t("auth.deleted"));
    else onToast(t("fav.storageError"));
    refresh();
  }

  function handleClearFavorites() {
    if (favorites.length === 0) return;
    if (!window.confirm(t("fav.clearConfirm"))) return;
    if (clearFavorites()) onToast(t("fav.cleared"));
    else onToast(t("fav.storageError"));
    refresh();
  }

  function handleRemoveFavorite(favorite) {
    if (removeFavorite(favorite.category, favorite.index)) {
      onToast(t("fav.removed"));
    } else {
      onToast(t("fav.storageError"));
    }
    refresh();
  }

  return (
    <aside
      id="favorites-panel"
      className="favorites-panel"
      aria-labelledby="fav-title"
      hidden={!open}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <div className="panel-header">
        <h2 id="fav-title" className="panel-title">
          {t("fav.title")}
        </h2>
        <button
          type="button"
          id="panel-close"
          className="btn btn-square"
          aria-label={t("dialog.close")}
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <section
        id="auth-section"
        aria-labelledby="auth-title"
        hidden={Boolean(username)}
      >
        <h3 id="auth-title" className="auth-title">
          {t(creating ? "auth.createTitle" : "auth.signInTitle")}
        </h3>
        <p id="auth-hint" className="auth-hint">
          {t(creating ? "auth.createHint" : "auth.signInHint")}
        </p>
        <form
          id="auth-form"
          className="auth-form"
          noValidate
          onSubmit={handleAuthSubmit}
        >
          <div>
            <label htmlFor="auth-username" className="eyebrow field-label">
              {t("auth.username")}
            </label>
            <input
              id="auth-username"
              ref={usernameRef}
              name="username"
              type="text"
              required
              minLength={2}
              maxLength={24}
              autoComplete="username"
              className="input"
              aria-describedby="auth-error"
              aria-invalid={authError ? "true" : undefined}
              value={usernameInput}
              onChange={(event) => setUsernameInput(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="auth-password" className="eyebrow field-label">
              {t("auth.password")}
            </label>
            <input
              id="auth-password"
              name="password"
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete={creating ? "new-password" : "current-password"}
              className="input"
              aria-describedby="auth-error"
              aria-invalid={authError ? "true" : undefined}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          <div id="auth-confirm-row" hidden={!creating}>
            <label htmlFor="auth-confirm" className="eyebrow field-label">
              {t("auth.confirm")}
            </label>
            <input
              id="auth-confirm"
              name="confirm"
              type="password"
              maxLength={128}
              autoComplete="new-password"
              className="input"
              aria-describedby="auth-error"
              aria-invalid={authError ? "true" : undefined}
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
            />
          </div>
          <label className="checkbox-label">
            <input
              type="checkbox"
              name="remember"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
            />
            <span>{t("auth.remember")}</span>
          </label>
          <button
            type="submit"
            id="auth-submit"
            className="btn btn-primary full-width"
            disabled={authBusy}
          >
            {t(creating ? "auth.createSubmit" : "auth.signInSubmit")}
          </button>
          <p
            id="auth-error"
            className="auth-error"
            role="alert"
            hidden={!authError}
          >
            {authError ? t(authError.key, authError.values) : ""}
          </p>
        </form>
        <button
          type="button"
          id="auth-reset"
          className="btn-link auth-reset"
          hidden={creating}
          onClick={handleResetAccount}
        >
          {t("auth.reset")}
        </button>
      </section>

      <section
        id="account-section"
        aria-labelledby="account-title"
        hidden={!username}
      >
        <h3 id="account-title" className="account-title">
          {t("account.greeting", { name: username ?? "" })}
        </h3>
        <p id="fav-counter" className="eyebrow fav-counter">
          {t("fav.counter", { n: favorites.length, max: MAX_FAVORITES })}
        </p>
        <ol
          id="fav-slots"
          className="favorite-slots"
          aria-label={t("fav.slots")}
        >
          {SLOT_POSITIONS.map((position) => {
            const favorite = favorites[position];
            if (!favorite) {
              return (
                <li key={position} className="favorite-slot">
                  <span className="slot-empty">{t("fav.emptySlot")}</span>
                </li>
              );
            }
            const item = slotItems[position] ?? null;
            const title = item
              ? getTitle(favorite.category, item)
              : `#${favorite.index}`;
            let picture = item ? (item.image ?? item.cover ?? null) : null;
            if (!picture && favorite.category === "houses") {
              picture = HOUSE_IMAGES[favorite.index];
            }
            return (
              <li key={position} className="favorite-slot slot-filled">
                {picture && (
                  <SmartImage
                    src={picture}
                    alt=""
                    className="slot-image"
                    width="40"
                    height="40"
                  />
                )}
                <span className="slot-label">
                  {`${t(`nav.${favorite.category}`)}: ${title}`}
                </span>
                <button
                  type="button"
                  className="slot-remove"
                  aria-label={`${t("fav.remove")}: ${title}`}
                  onClick={() => handleRemoveFavorite(favorite)}
                >
                  ×
                </button>
              </li>
            );
          })}
        </ol>
        <div className="account-actions">
          <button
            type="button"
            id="fav-clear"
            className="btn-link"
            onClick={handleClearFavorites}
          >
            {t("fav.clear")}
          </button>
          <button
            type="button"
            id="signout-btn"
            className="btn btn-compact"
            onClick={handleSignOut}
          >
            {t("auth.signOut")}
          </button>
          <button
            type="button"
            id="delete-account-btn"
            className="btn-link text-seal"
            onClick={handleDeleteAccount}
          >
            {t("auth.delete")}
          </button>
        </div>
      </section>
    </aside>
  );
}
