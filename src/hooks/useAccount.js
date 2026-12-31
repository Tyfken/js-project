import { useCallback, useEffect, useState } from "react";
import { STORAGE_KEYS } from "../config.js";
import { hasAccount, isSignedIn, getCurrentUsername } from "../auth/auth.js";
import { getFavorites } from "../storage/favorites.js";

/**
 * Account and favorite data live in localStorage. This hook re-reads them
 * after every change (refresh) and whenever another tab edits the same data.
 */
export function useAccount() {
  const [, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((version) => version + 1), []);

  useEffect(() => {
    function handleStorage(event) {
      if (
        event.key === null ||
        event.key === STORAGE_KEYS.account ||
        event.key === STORAGE_KEYS.session
      ) {
        refresh();
      }
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [refresh]);

  const signedIn = isSignedIn();
  const username = signedIn ? getCurrentUsername() : null;
  const accountExists = hasAccount();
  const favorites = signedIn ? getFavorites().slice() : [];

  function isFavorite(category, index) {
    return favorites.some(
      (favorite) =>
        favorite.category === category && favorite.index === Number(index),
    );
  }

  return {
    signedIn,
    username,
    accountExists,
    favorites,
    isFavorite,
    refresh,
  };
}
