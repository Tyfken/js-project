import { useState } from "react";
import { HOUSE_IMAGES } from "../config.js";
import { useI18n } from "../i18n/i18n.jsx";
import { hasValue } from "../utils.js";
import { getTitle } from "../ui/messages.js";

// Some API color names are not exact CSS colors. Map them to readable swatches.
const COLOR_MAP = {
  red: "#8e1f1f",
  scarlet: "#8e1f1f",
  gold: "#c9a227",
  blue: "#27407a",
  bronze: "#a0722c",
  yellow: "#d9b22a",
  black: "#1a1a1a",
  green: "#1f5c3a",
  silver: "#b5b8bd",
};

/** An image that hides itself when the URL is missing or fails to load. */
export function SmartImage({ src, alt, className, width, height }) {
  const [failedSrc, setFailedSrc] = useState(null);
  if (!src || failedSrc === src) return null;
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      width={width}
      height={height}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
    />
  );
}

/** The bookmark button used by cards (icon only) and the detail dialog (with text). */
export function FavoriteButton({ saved, onToggle, labeled = false }) {
  const { t } = useI18n();
  const label = saved ? t("fav.remove") : t("fav.add");
  return (
    <button
      type="button"
      className={labeled ? "btn favorite-button" : "favorite-button"}
      aria-pressed={saved}
      onClick={onToggle}
    >
      <svg
        className={labeled ? "icon icon-small" : "icon"}
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          d="M6 3h12v18l-6-4.5L6 21z"
          fill="none"
          stroke="currentColor"
          strokeWidth={labeled ? 1.8 : 1.6}
          strokeLinejoin="round"
        />
      </svg>
      <span className={labeled ? undefined : "sr-only"}>{label}</span>
    </button>
  );
}

function CardPlate({ children }) {
  return (
    <div className="card-plate">
      <svg className="plate-glyph" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 1.5l2.1 8.4 8.4 2.1-8.4 2.1L12 22.5l-2.1-8.4L1.5 12l8.4-2.1z"
        />
      </svg>
      {children}
    </div>
  );
}

function TagList({ values }) {
  return (
    <ul className="tags">
      {values.map((entry, position) => (
        <li key={position} className="chip-item">
          {String(entry)}
        </li>
      ))}
    </ul>
  );
}

function ColorList({ values }) {
  return (
    <ul className="tags">
      {values.map((entry, position) => (
        <li key={position} className="chip-item color-item">
          <span
            className="color-swatch"
            style={{
              backgroundColor:
                COLOR_MAP[String(entry).toLowerCase()] ?? String(entry),
            }}
          />
          {String(entry)}
        </li>
      ))}
    </ul>
  );
}

/**
 * One card body for all four categories.
 * detailed=true is used inside the detail dialog: the title and action
 * buttons are left out because the dialog has its own heading and buttons.
 */
function CardArticle({
  category,
  item,
  detailed,
  saved,
  onDetails,
  onToggleFavorite,
}) {
  const { t } = useI18n();
  const title = getTitle(category, item);

  if (category === "spells") {
    return (
      <article className="card-article spell-article">
        {!detailed && hasValue(item.spell) && (
          <h3 className="card-title">{item.spell}</h3>
        )}
        {hasValue(item.use) && <p className="spell-use">{item.use}</p>}
        {!detailed && (
          <div className="card-actions">
            <button type="button" className="btn-link link-arrow" onClick={onDetails}>
              {t("card.details")}
            </button>
            <FavoriteButton saved={saved} onToggle={onToggleFavorite} />
          </div>
        )}
      </article>
    );
  }

  let plateContent = null;
  if (category === "characters") {
    plateContent = (
      <>
        <SmartImage
          src={item.image}
          alt={title}
          className="card-image"
          width="300"
          height="400"
        />
        {hasValue(item.hogwartsHouse) && (
          <p className="house-badge">{item.hogwartsHouse}</p>
        )}
      </>
    );
  } else if (category === "books") {
    plateContent = (
      <SmartImage
        src={item.cover}
        alt={title}
        className="card-image"
        width="300"
        height="450"
      />
    );
  } else if (category === "houses") {
    plateContent = (
      <SmartImage
        src={item.image || HOUSE_IMAGES[item.index]}
        alt={title}
        className="card-image house-image"
        width="230"
        height="253"
      />
    );
  }

  return (
    <article className="card-article">
      <CardPlate>{plateContent}</CardPlate>
      <div className="card-content">
        {category === "characters" && (
          <>
            <div>
              {!detailed && hasValue(item.fullName) && (
                <h3 className="card-title">{item.fullName}</h3>
              )}
              {hasValue(item.nickname) && (
                <p className="card-subtitle">{item.nickname}</p>
              )}
            </div>
            <dl className="meta">
              {hasValue(item.interpretedBy) && (
                <div>
                  <dt>{t("field.actor")}</dt>
                  <dd>{item.interpretedBy}</dd>
                </div>
              )}
              {hasValue(item.birthdate) && (
                <div>
                  <dt>{t("field.born")}</dt>
                  <dd>{item.birthdate}</dd>
                </div>
              )}
              {hasValue(item.children) && (
                <div>
                  <dt>{t("field.children")}</dt>
                  <dd>
                    <TagList values={item.children} />
                  </dd>
                </div>
              )}
            </dl>
          </>
        )}

        {category === "books" && (
          <>
            {hasValue(item.number) && (
              <p className="eyebrow book-number">
                {t("field.bookNo", { n: item.number })}
              </p>
            )}
            <div>
              {!detailed && hasValue(item.title) && (
                <h3 className="card-title">{item.title}</h3>
              )}
              {hasValue(item.originalTitle) && (
                <p className="card-subtitle">{item.originalTitle}</p>
              )}
            </div>
            <dl className="meta">
              {hasValue(item.releaseDate) && (
                <div>
                  <dt>{t("field.released")}</dt>
                  <dd>{item.releaseDate}</dd>
                </div>
              )}
              {hasValue(item.pages) && (
                <div>
                  <dt>{t("field.pages")}</dt>
                  <dd>{item.pages}</dd>
                </div>
              )}
            </dl>
            {hasValue(item.description) && (
              <p className="card-description">{item.description}</p>
            )}
          </>
        )}

        {category === "houses" && (
          <>
            {!detailed && hasValue(item.house) && (
              <h3 className="card-title">{item.house}</h3>
            )}
            <dl className="meta">
              {hasValue(item.founder) && (
                <div>
                  <dt>{t("field.founder")}</dt>
                  <dd>{item.founder}</dd>
                </div>
              )}
              {hasValue(item.animal) && (
                <div>
                  <dt>{t("field.animal")}</dt>
                  <dd>{item.animal}</dd>
                </div>
              )}
              {hasValue(item.colors) && (
                <div>
                  <dt>{t("field.colors")}</dt>
                  <dd>
                    <ColorList values={item.colors} />
                  </dd>
                </div>
              )}
            </dl>
          </>
        )}

        {!detailed && (
          <div className="card-actions">
            <button type="button" className="btn-link link-arrow" onClick={onDetails}>
              {t("card.details")}
            </button>
            <FavoriteButton saved={saved} onToggle={onToggleFavorite} />
          </div>
        )}
      </div>
    </article>
  );
}

/** One result card inside a list. */
export function Card({ category, item, saved, onDetails, onToggleFavorite }) {
  return (
    <li
      className="card"
      data-category={category}
      data-index={String(item.index)}
    >
      <CardArticle
        category={category}
        item={item}
        detailed={false}
        saved={saved}
        onDetails={() => onDetails(category, item)}
        onToggleFavorite={() => onToggleFavorite(category, item)}
      />
    </li>
  );
}

/** The body shown inside the detail dialog. */
export function CardDetail({ category, item, saved, onToggleFavorite }) {
  return (
    <CardArticle
      category={category}
      item={item}
      detailed
      saved={saved}
      onToggleFavorite={() => onToggleFavorite(category, item)}
    />
  );
}

/** Loading placeholder card. */
export function SkeletonCard() {
  return (
    <li className="skeleton" aria-hidden="true">
      <div className="skeleton-image"></div>
      <div className="skeleton-lines">
        <div className="skeleton-line"></div>
        <div className="skeleton-line skeleton-line-short"></div>
      </div>
    </li>
  );
}
