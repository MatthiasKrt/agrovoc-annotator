import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { de } from "./de";
import { en, type Messages } from "./en";
import flagDe from "./flags/de.svg";
import flagEn from "./flags/en.svg";

/** To add a language, create its file and flag and list both here. */
export const UI_LANGUAGES = { de, en } satisfies Record<string, Messages>;
export type UiLanguage = keyof typeof UI_LANGUAGES;
export const FLAGS: Record<UiLanguage, string> = { de: flagDe, en: flagEn };

const KEY = "agrovoc-annotator.uiLang";
const AGROVOC_KEY = "agrovoc-annotator.lang";
const isSupported = (lang: string | null): lang is UiLanguage => lang !== null && Object.hasOwn(UI_LANGUAGES, lang);

/** The saved choice, otherwise the first supported browser language, otherwise English. */
export function initialLanguage(saved: string | null, preferred: readonly string[]): UiLanguage {
  if (isSupported(saved)) return saved;
  return preferred.map((l) => l.split("-")[0]).find(isSupported) ?? "en";
}

interface I18n {
  t: Messages;
  uiLang: UiLanguage;
  /** Also switches the AGROVOC language. */
  setUiLang: (lang: UiLanguage) => void;
  /** Language of the AGROVOC search; can be changed independently of the interface. */
  agrovocLang: string;
  setAgrovocLang: (lang: string) => void;
}

const Context = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [uiLang, setLang] = useState(() => initialLanguage(localStorage.getItem(KEY), navigator.languages));
  const [agrovocLang, setAgrovoc] = useState(() => localStorage.getItem(AGROVOC_KEY) ?? uiLang);
  const t = UI_LANGUAGES[uiLang];

  useEffect(() => {
    document.documentElement.lang = uiLang;
    document.title = t.appName;
  }, [uiLang, t]);

  const setAgrovocLang = (lang: string) => {
    localStorage.setItem(AGROVOC_KEY, lang);
    setAgrovoc(lang);
  };
  const setUiLang = (lang: UiLanguage) => {
    localStorage.setItem(KEY, lang);
    setLang(lang);
    setAgrovocLang(lang);
  };
  return <Context value={{ t, uiLang, setUiLang, agrovocLang, setAgrovocLang }}>{children}</Context>;
}

export function useI18n(): I18n {
  const value = useContext(Context);
  if (!value) throw new Error("useI18n must be used within I18nProvider");
  return value;
}
