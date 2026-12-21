import { useMemo } from "react";
import { LANGUAGES } from "./agrovoc";
import { useI18n } from "./i18n";

interface Props {
  label: string;
  value: string;
  onChange: (lang: string) => void;
}

/** Selects one of the languages of AGROVOC, not the language of the user interface. */
export function LanguageSelect({ label, value, onChange }: Props) {
  const { uiLang } = useI18n();
  const options = useMemo(() => {
    const names = new Intl.DisplayNames([uiLang], { type: "language" });
    return LANGUAGES.map((code) => ({ code, name: names.of(code) ?? code })).sort((a, b) =>
      a.name.localeCompare(b.name, uiLang),
    );
  }, [uiLang]);

  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map(({ code, name }) => (
        <option key={code} value={code}>{name}</option>
      ))}
    </select>
  );
}
