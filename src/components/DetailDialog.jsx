import { useEffect, useRef } from "react";
import { useI18n } from "../i18n/i18n.jsx";
import { CardDetail, FavoriteButton } from "./Card.jsx";
import { getTitle } from "../ui/messages.js";

/** Native <dialog> for item details, with its own heading and favorite button. */
export function DetailDialog({ detail, onClose, saved, onToggleFavorite }) {
  const { t } = useI18n();
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (detail && !dialog.open) {
      dialog.showModal();
    } else if (!detail && dialog.open) {
      dialog.close();
    }
  }, [detail]);

  function handleBackdropClick(event) {
    // Clicking the dialog element itself means clicking the backdrop area.
    if (event.target === dialogRef.current) dialogRef.current.close();
  }

  return (
    <dialog
      id="detail-dialog"
      className="dialog"
      aria-labelledby="detail-title"
      ref={dialogRef}
      onClose={onClose}
      onClick={handleBackdropClick}
    >
      {detail && (
        <article>
          <header className="dialog-header">
            <h2 id="detail-title" className="dialog-title">
              {getTitle(detail.category, detail.item)}
            </h2>
            <button
              type="button"
              className="btn btn-square"
              aria-label={t("dialog.close")}
              onClick={() => dialogRef.current?.close()}
            >
              ×
            </button>
          </header>
          <div id="detail-body" className="dialog-body">
            <CardDetail
              category={detail.category}
              item={detail.item}
              saved={saved}
              onToggleFavorite={() =>
                onToggleFavorite(detail.category, detail.item)
              }
            />
          </div>
          <footer className="dialog-footer">
            <FavoriteButton
              labeled
              saved={saved}
              onToggle={() => onToggleFavorite(detail.category, detail.item)}
            />
          </footer>
        </article>
      )}
    </dialog>
  );
}
