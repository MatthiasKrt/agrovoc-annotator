import { LANGUAGES } from "./agrovoc";

const languageNames = new Intl.DisplayNames(["en"], { type: "language" });

interface Props {
  label: string;
  value: string;
  onChange: (lang: string) => void;
}

export function LanguageSelect({ label, value, onChange }: Props) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {LANGUAGES.map((l) => (
        <option key={l} value={l}>{languageNames.of(l)}</option>
      ))}
    </select>
  );
}
