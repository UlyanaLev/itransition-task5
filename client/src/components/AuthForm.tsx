import { useState } from "react";
import type { FormEvent } from "react";
import type { Banner } from "../types/user";
import type { Language } from "../i18n";
import { translate } from "../i18n";
import { Notice } from "./Notice";

export type AuthMode = "login" | "register";

interface AuthFormProps {
  mode: AuthMode;
  busy: boolean;
  language: Language;
  banner: Banner | null;
  verification: Banner | null;
  onModeChange: (mode: AuthMode) => void;
  onGoogleClick: () => void;
  onSubmit: (mode: AuthMode, name: string, email: string, password: string) => Promise<void>;
}

export function AuthForm({ mode, busy, language, banner, verification, onModeChange, onGoogleClick, onSubmit }: AuthFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void onSubmit(mode, name, email, password);
  }

  function changeMode(next: AuthMode) {
    setPassword("");
    onModeChange(next);
  }

  const registering = mode === "register";
  return (
    <section className="auth-card" aria-labelledby="auth-heading">
      <div className="eyebrow">{translate(language, "accessEyebrow")}</div>
      <h1 id="auth-heading">{translate(language, registering ? "createHeading" : "welcomeBack")}</h1>
      <p className="muted-copy">
        {translate(language, registering ? "joinWorkspace" : "signInWorkspace")}
      </p>
      <Notice banner={banner} verification={verification} language={language} />
      <form onSubmit={submit}>
        {registering && (
          <div className="mb-3">
            <label className="form-label" htmlFor="name">{translate(language, "name")}</label>
            <input id="name" className="form-control" placeholder={translate(language, "namePlaceholder")}
              autoComplete="name" value={name}
              onChange={(event) => setName(event.target.value)} required disabled={busy} />
          </div>
        )}
        <div className="mb-3">
          <label className="form-label" htmlFor="email">{translate(language, "email")}</label>
          <input id="email" type="email" className="form-control" placeholder={translate(language, "emailPlaceholder")}
            autoComplete="email" value={email}
            onChange={(event) => setEmail(event.target.value)} required disabled={busy} />
        </div>
        <div className="mb-4">
          <label className="form-label" htmlFor="password">{translate(language, "password")}</label>
          <input id="password" type="password" className="form-control" placeholder={translate(language, "passwordPlaceholder")}
            minLength={1}
            autoComplete={registering ? "new-password" : "current-password"} value={password}
            onChange={(event) => setPassword(event.target.value)} required disabled={busy} />
        </div>
        <button className="btn btn-primary w-100 auth-submit" type="submit" disabled={busy}>
          {busy ? translate(language, "pleaseWait")
            : translate(language, registering ? "createAccount" : "signIn")}
        </button>
      </form>
      <div className="auth-divider"><span>{translate(language, "continueWith")}</span></div>
      <button type="button" className="btn google-button" onClick={onGoogleClick} disabled={busy}>
        <span className="google-mark" aria-hidden="true">G</span>
        {translate(language, "google")}
      </button>
      <p className="auth-switch">
        {translate(language, registering ? "alreadyAccount" : "newToWorkspace")}{" "}
        <button type="button" className="text-link" disabled={busy}
          onClick={() => changeMode(registering ? "login" : "register")}>
          {translate(language, registering ? "signIn" : "createAccount")}
        </button>
      </p>
    </section>
  );
}
