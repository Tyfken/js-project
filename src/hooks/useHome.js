import { useEffect, useState } from "react";
import { getAll, getTeaser } from "../api/endpoints.js";
import { translate } from "../i18n/i18n.jsx";
import { getErrorMessage } from "../ui/messages.js";

const EMPTY_TEASERS = { characters: [], books: [], houses: [], spells: [] };

/**
 * Home screen data: four teaser lists and the spell of the day.
 * Each request catches its own error, so one failed category does not hide the rest.
 */
export function useHome({ active, language, t, refreshCount, toast }) {
  const [teasers, setTeasers] = useState(EMPTY_TEASERS);
  const [spellOfDay, setSpellOfDay] = useState(null);

  useEffect(() => {
    if (!active) return undefined;
    let cancelled = false;

    async function loadTeaser(category) {
      try {
        const items = await getTeaser(language, category);
        return { ok: true, category, items };
      } catch (error) {
        return { ok: false, category, error };
      }
    }

    async function loadSpellOfDay() {
      try {
        const spells = await getAll(language, "spells");
        if (spells.length === 0) return { ok: true, spell: null };
        const dayNumber = Math.floor(Date.now() / 86400000); // one day in ms
        return { ok: true, spell: spells[dayNumber % spells.length] };
      } catch (error) {
        return { ok: false, error };
      }
    }

    async function load() {
      const results = await Promise.all([
        loadTeaser("characters"),
        loadTeaser("books"),
        loadTeaser("houses"),
        loadTeaser("spells"),
        loadSpellOfDay(),
      ]);
      if (cancelled) return;

      const teaserResults = results.slice(0, 4);
      const spellResult = results[4];
      let failedCount = 0;
      let firstError = null;
      for (const result of results) {
        if (!result.ok) {
          failedCount++;
          if (firstError === null) firstError = result.error;
        }
      }

      setTeasers((previous) => {
        const next = { ...previous };
        for (const result of teaserResults) {
          if (result.ok) next[result.category] = result.items;
        }
        return next;
      });
      if (spellResult.ok) setSpellOfDay(spellResult.spell);

      if (failedCount === results.length) {
        toast(getErrorMessage(firstError, t));
      } else if (failedCount > 0) {
        toast(translate(language, "error.unknown"));
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [active, language, t, refreshCount, toast]);

  return { teasers, spellOfDay };
}
