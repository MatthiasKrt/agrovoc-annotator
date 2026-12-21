import { useRef, useState } from "react";
import { FLAGS, UI_LANGUAGES, type UiLanguage, useI18n } from "./i18n";

const codes = Object.keys(UI_LANGUAGES) as UiLanguage[];

const Choice = ({ code }: { code: UiLanguage }) => (
  <>
    <img src={FLAGS[code]} alt="" /> <span lang={code}>{UI_LANGUAGES[code].languageName}</span>
  </>
);

/** Not a select element, because its options cannot contain images. */
export function UiLanguageMenu() {
  const { t, uiLang, setUiLang } = useI18n();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  return (
    <div
      className="ui-language"
      onKeyDown={(e) => e.key === "Escape" && open && close()}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
    >
      <button
        ref={button}
        aria-label={`${t.uiLanguage}: ${t.languageName}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Choice code={uiLang} /> <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <ul>
          {codes.map((code) => (
            <li key={code}>
              <button
                aria-current={code === uiLang}
                onClick={() => {
                  setUiLang(code);
                  close();
                }}
              >
                <Choice code={code} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
