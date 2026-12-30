import type { Banner } from "../types/user";
import type { Language } from "../i18n";
import { localizedError, translate } from "../i18n";

interface NoticeProps {
  banner: Banner | null;
  verification: Banner | null;
  language: Language;
}

export function Notice({ banner, verification, language }: NoticeProps) {
  const notices = [verification, banner].filter((notice): notice is Banner => notice !== null);
  const message = (text: string) => {
    if (text === "You have signed out.") return translate(language, "signedOut");
    if (text === "Signed in successfully.") return translate(language, "signedIn");
    if (text === "Registration successful. Please check your email for verification.") {
      return translate(language, "registrationSuccess");
    }
    if (text === "Verification processed. Eligible unverified accounts are now active.") {
      return translate(language, "verificationSuccess");
    }
    if (text === "Verification failed: the link is missing a token.") {
      return translate(language, "verificationMissing");
    }
    if (text.startsWith("Verification failed: ")) {
      return translate(language, "verificationFailed", {
        message: localizedError(text.slice("Verification failed: ".length), language),
      });
    }
    if (text === "Your session is unavailable or has ended. Please sign in to continue.") {
      return translate(language, "sessionEnded");
    }
    if (text === "Google sign-in is not configured yet. Use your email and password instead.") {
      return translate(language, "googleNotConfigured");
    }
    return localizedError(text, language);
  };
  return (
    <div className="notice-slot" aria-live="polite" aria-atomic="true">
      {notices.length > 0 && (
        <div className={`notice notice-${notices.some((notice) => notice.kind === "danger") ? "danger" : notices[0].kind}`}>
          {notices.map((notice, index) => <p key={`${index}-${notice.text}`}>{message(notice.text)}</p>)}
        </div>
      )}
    </div>
  );
}
