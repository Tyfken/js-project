import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n/i18n.jsx";

/**
 * Ask which full favorite slot should be replaced.
 * Mounted only while a swap is pending; Cancel, Escape and Replace all
 * report back through the callbacks supplied by App.
 */
export function SwapDialog({ labels, incomingTitle, onCancel, onConfirm }) {
  const { t } = useI18n();
  const dialogRef = useRef(null);
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      id="swap-dialog"
      className="dialog swap-dialog"
      aria-labelledby="swap-title"
      ref={dialogRef}
      onClose={onCancel}
    >
      <form onSubmit={(event) => event.preventDefault()}>
        <h2 id="swap-title">{t("fav.fullTitle")}</h2>
        <p className="swap-description">
          <span>{t("fav.fullBody")}</span>{" "}
          <strong id="swap-incoming">{incomingTitle}</strong>
        </p>
        <fieldset id="swap-options" className="swap-options">
          <legend className="sr-only">{t("fav.replaceWhich")}</legend>
          {labels.map((label, slot) => (
            <label key={slot} className="swap-option">
              <input
                type="radio"
                name="swap"
                value={String(slot)}
                checked={selected === slot}
                onChange={() => setSelected(slot)}
              />
              {label}
            </label>
          ))}
        </fieldset>
        <menu className="dialog-actions">
          <button type="button" className="btn" onClick={onCancel}>
            {t("dialog.cancel")}
          </button>
          <button
            type="button"
            id="swap-confirm"
            className="btn btn-primary"
            onClick={() => onConfirm(selected)}
          >
            {t("fav.replace")}
          </button>
        </menu>
      </form>
    </dialog>
  );
}
