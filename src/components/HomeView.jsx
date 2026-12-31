import { useI18n } from "../i18n/i18n.jsx";
import { Card } from "./Card.jsx";

const RANDOM_BUTTONS = [
  ["characters", "home.randomCharacter"],
  ["books", "home.randomBook"],
  ["houses", "home.randomHouse"],
  ["spells", "home.randomSpell"],
];

const TEASERS = [
  ["characters", "home.seeAllCharacters", "teaser-grid"],
  ["books", "home.seeAllBooks", "teaser-grid"],
  ["houses", "home.seeAllHouses", "teaser-grid teaser-grid-wide"],
  ["spells", "home.seeAllSpells", "teaser-grid teaser-grid-wide"],
];

/** Home screen: random buttons, spell of the day, and four teaser lists. */
export function HomeView({
  hidden,
  teasers,
  spellOfDay,
  onOpenCategory,
  onShowRandom,
  onDetails,
  onToggleFavorite,
  isFavorite,
}) {
  const { t } = useI18n();

  return (
    <section
      id="view-home"
      className="home-view"
      aria-labelledby="home-title"
      hidden={hidden}
    >
      <div className="home-intro">
        <div>
          <h2 id="home-title" className="home-title">
            {t("home.title")}
          </h2>
          <section
            id="surprise"
            className="surprise-section"
            aria-labelledby="surprise-title"
          >
            <h3 id="surprise-title" className="eyebrow surprise-title">
              {t("home.surprise")}
            </h3>
            <ul className="surprise-list">
              {RANDOM_BUTTONS.map(([category, labelKey]) => (
                <li key={category}>
                  <button
                    type="button"
                    data-random={category}
                    className="btn btn-dashed"
                    onClick={() => onShowRandom(category)}
                  >
                    {t(labelKey)}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <article
          id="spell-of-the-day"
          className="spell-of-day"
          aria-labelledby="sotd-title"
        >
          <h3 id="sotd-title" className="eyebrow spell-of-day-title">
            {t("home.spellOfDay")}
          </h3>
          <p className="spell-of-day-name">{spellOfDay?.spell ?? ""}</p>
          <p className="spell-of-day-use">{spellOfDay?.use ?? ""}</p>
        </article>
      </div>

      {TEASERS.map(([category, seeAllKey, gridClass]) => (
        <section
          key={category}
          data-teaser={category}
          className="teaser"
          aria-labelledby={`teaser-${category}-title`}
        >
          <div className="section-heading">
            <h3 id={`teaser-${category}-title`}>{t(`nav.${category}`)}</h3>
            <button
              type="button"
              className="btn-link link-arrow"
              data-category={category}
              onClick={() => onOpenCategory(category)}
            >
              {t(seeAllKey)}
            </button>
          </div>
          <ul className={gridClass}>
            {(teasers[category] ?? []).map((item) => (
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
        </section>
      ))}
    </section>
  );
}
