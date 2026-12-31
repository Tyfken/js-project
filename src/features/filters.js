/*
 * FILTERS — Pure functions for filter choices, active filters and matching.
 *
 * The React version keeps filter values in state instead of reading form
 * controls from the DOM. The matching rules are the same as the vanilla app:
 * every active rule must pass (AND).
 */

import { normalizeText, getYear, getFirstLetter } from "../utils.js";

// Select fields whose values must exist in the options for the current data.
const SELECT_FIELDS = {
  characters: ["house", "decade", "initial"],
  books: [],
  houses: ["animal", "color"],
  spells: ["initial", "words"],
};

// Empty filter values for each category (same shapes as the old form controls).
export const DEFAULT_FILTERS = {
  characters: {
    house: "",
    hasActor: false,
    hasChildren: false,
    decade: "",
    initial: "",
  },
  books: { yearMin: "", yearMax: "", pagesMin: "", pagesMax: "" },
  houses: { animal: "", color: "" },
  spells: { initial: "", keyword: "", words: "" },
};

// Translation keys for the field labels, in the same order as the old forms.
export const FILTER_FIELD_LABELS = {
  characters: {
    house: "filter.house",
    hasActor: "filter.hasActor",
    hasChildren: "filter.hasChildren",
    decade: "filter.decade",
    initial: "filter.initial",
  },
  books: {
    yearMin: "filter.yearFrom",
    yearMax: "filter.yearTo",
    pagesMin: "filter.pagesMin",
    pagesMax: "filter.pagesMax",
  },
  houses: { animal: "filter.animal", color: "filter.color" },
  spells: {
    initial: "filter.initial",
    keyword: "filter.keyword",
    words: "filter.words",
  },
};

export const FILTER_LEGEND_KEYS = {
  characters: "filter.characters",
  books: "filter.books",
  houses: "filter.houses",
  spells: "filter.spells",
};

export const WORD_OPTIONS = [
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3+" },
];

/** Fresh copy of every category's empty filter values. */
export function createEmptyFilters() {
  return {
    characters: { ...DEFAULT_FILTERS.characters },
    books: { ...DEFAULT_FILTERS.books },
    houses: { ...DEFAULT_FILTERS.houses },
    spells: { ...DEFAULT_FILTERS.spells },
  };
}

/** Build first-letter choices from either character names or spell names. */
function getInitialChoices(items, titleField) {
  const letters = [];
  for (const item of items) {
    const letter = getFirstLetter(item[titleField]);
    if (letter !== "" && !letters.includes(letter)) letters.push(letter);
  }
  letters.sort();
  return letters.map((letter) => ({ value: letter, label: letter }));
}

/**
 * Build the select choices for one category from ALL items in that category.
 * Returns an object keyed by select name, for example { house: [...], decade: [...] }.
 */
export function getFilterOptions(category, items, houseList) {
  if (category === "characters") {
    const house = (houseList ?? []).map((entry, index) => ({
      value: String(index),
      label: entry.house,
    }));

    const decades = [];
    for (const character of items ?? []) {
      const birthYear = getYear(character.birthdate);
      if (Number.isFinite(birthYear)) {
        const decade = Math.floor(birthYear / 10) * 10;
        if (!decades.includes(decade)) decades.push(decade);
      }
    }
    decades.sort((a, b) => a - b);

    return {
      house,
      decade: decades.map((decade) => ({
        value: String(decade),
        label: `${decade}s`,
      })),
      initial: getInitialChoices(items ?? [], "fullName"),
    };
  }

  if (category === "houses") {
    const animal = [];
    const colors = [];
    for (const house of items ?? []) {
      if (house.animal) {
        animal.push({ value: String(house.index), label: house.animal });
      }
      if (Array.isArray(house.colors)) {
        for (const color of house.colors) {
          if (!colors.includes(color)) colors.push(color);
        }
      }
    }
    colors.sort();
    return {
      animal,
      color: colors.map((color) => ({ value: color, label: color })),
    };
  }

  if (category === "spells") {
    return { initial: getInitialChoices(items ?? [], "spell") };
  }

  // Books use number inputs, so there are no dynamic book choices to build.
  return {};
}

function isValidYear(value) {
  if (value === "") return true;
  const number = Number(value);
  return Number.isInteger(number) && number >= 1900 && number <= 2100;
}

function isValidPositive(value) {
  if (value === "") return true;
  const number = Number(value);
  return Number.isInteger(number) && number >= 1;
}

/** Names of book filter inputs that break the HTML min/max rules. */
export function getInvalidFilterNames(category, filters) {
  const invalid = new Set();
  if (category !== "books" || !filters) return invalid;
  if (!isValidYear(filters.yearMin ?? "")) invalid.add("yearMin");
  if (!isValidYear(filters.yearMax ?? "")) invalid.add("yearMax");
  if (!isValidPositive(filters.pagesMin ?? "")) invalid.add("pagesMin");
  if (!isValidPositive(filters.pagesMax ?? "")) invalid.add("pagesMax");
  return invalid;
}

/** Select values that no longer exist in the current options (for example after a language change). */
export function getStaleSelectNames(category, filters, options) {
  const stale = [];
  for (const name of SELECT_FIELDS[category] ?? []) {
    const value = String(filters?.[name] ?? "").trim();
    if (value === "") continue;
    const choices = name === "words" ? WORD_OPTIONS : (options?.[name] ?? []);
    if (!choices.some((choice) => String(choice.value) === value)) {
      stale.push(name);
    }
  }
  return stale;
}

/**
 * Keep only usable active filters: valid non-empty values whose choices exist.
 * Invalid number inputs are ignored, exactly like the old checkValidity() skip.
 */
export function getActiveFilters(category, filters, options) {
  const shape = DEFAULT_FILTERS[category];
  const active = {};
  if (!shape) return active;

  const invalid = getInvalidFilterNames(category, filters);
  for (const name of Object.keys(shape)) {
    const value = filters?.[name];

    if (typeof shape[name] === "boolean") {
      if (value === true) active[name] = true;
      continue;
    }

    if (invalid.has(name)) continue;
    const text = String(value ?? "").trim();
    if (text === "") continue;

    if ((SELECT_FIELDS[category] ?? []).includes(name)) {
      const choices = name === "words" ? WORD_OPTIONS : (options?.[name] ?? []);
      if (!choices.some((choice) => String(choice.value) === text)) continue;
    }
    active[name] = text;
  }
  return active;
}

/** Create readable labels for the removable filter chips above the results. */
export function describeFilters(category, activeFilters, options, t) {
  const labels = FILTER_FIELD_LABELS[category] ?? {};
  const descriptions = [];

  for (const name of Object.keys(labels)) {
    if (!activeFilters[name]) continue;

    const base = t(labels[name]);
    const raw = activeFilters[name];
    if (raw === true) {
      descriptions.push({ name, label: base });
      continue;
    }

    let displayed = String(raw);
    if ((SELECT_FIELDS[category] ?? []).includes(name)) {
      const choices = name === "words" ? WORD_OPTIONS : (options?.[name] ?? []);
      const found = choices.find(
        (choice) => String(choice.value) === displayed,
      );
      if (found) displayed = found.label;
    }
    descriptions.push({ name, label: `${base}: ${displayed}` });
  }
  return descriptions;
}

/** Count words without counting extra spaces as words. */
function countWords(text) {
  const parts = String(text ?? "")
    .trim()
    .split(/\s+/);
  let count = 0;
  for (const part of parts) {
    if (part !== "") count++;
  }
  return count;
}

/** Check one item against all active rules. false means exclude the item. */
function itemMatchesFilters(category, item, filters, houseList) {
  for (const name of Object.keys(filters)) {
    const value = filters[name];

    if (category === "characters") {
      if (name === "house") {
        const selectedHouse = houseList[Number(value)];
        if (
          !selectedHouse ||
          normalizeText(item.hogwartsHouse) !==
            normalizeText(selectedHouse.house)
        )
          return false;
      }
      if (name === "hasActor" && !item.interpretedBy) return false;
      if (
        name === "hasChildren" &&
        (!Array.isArray(item.children) || item.children.length === 0)
      )
        return false;
      if (name === "decade") {
        const decade = Math.floor(getYear(item.birthdate) / 10) * 10;
        if (decade !== Number(value)) return false;
      }
      if (name === "initial" && getFirstLetter(item.fullName) !== value)
        return false;
    }

    if (category === "books") {
      if (name === "yearMin" && !(getYear(item.releaseDate) >= Number(value)))
        return false;
      if (name === "yearMax" && !(getYear(item.releaseDate) <= Number(value)))
        return false;
      if (name === "pagesMin" && !(item.pages >= Number(value))) return false;
      if (name === "pagesMax" && !(item.pages <= Number(value))) return false;
    }

    if (category === "houses") {
      if (name === "animal" && item.index !== Number(value)) return false;
      if (
        name === "color" &&
        (!Array.isArray(item.colors) || !item.colors.includes(value))
      )
        return false;
    }

    if (category === "spells") {
      if (name === "initial" && getFirstLetter(item.spell) !== value)
        return false;
      if (
        name === "keyword" &&
        !normalizeText(item.use).includes(normalizeText(value))
      )
        return false;
      if (name === "words") {
        const words = countWords(item.spell);
        if (value === "3" && words < 3) return false;
        if (value !== "3" && words !== Number(value)) return false;
      }
    }
  }
  return true; // No rule failed, so keep this item.
}

/** Return a new list containing only matching items. Empty filters keep everything. */
export function applyFilters(category, items, filters, houseList) {
  const matchingItems = [];
  for (const item of items) {
    if (itemMatchesFilters(category, item, filters, houseList)) {
      matchingItems.push(item);
    }
  }
  return matchingItems;
}
