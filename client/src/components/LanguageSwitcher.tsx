import type { Language } from "../i18n";
import { translate } from "../i18n";

interface LanguageSwitcherProps {
  language: Language;
  onChange: (language: Language) => void;
}

export function LanguageSwitcher({ language, onChange }: LanguageSwitcherProps) {
  return (
    <div className="language-switch" role="group" aria-label={translate(language, "language")}>
      <button type="button" className={language === "en" ? "language-active" : ""}
        aria-pressed={language === "en"} onClick={() => onChange("en")}>
        EN
      </button>
      <span aria-hidden="true">|</span>
      <button type="button" className={language === "ru" ? "language-active" : ""}
        aria-pressed={language === "ru"} onClick={() => onChange("ru")}>
        RU
      </button>
    </div>
  );
}
