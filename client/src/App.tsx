import { useCallback, useEffect, useState } from "react";
import { apiRequest, errorMessage, isUnauthorized, unauthorizedEvent } from "./api/client";
import { AuthForm } from "./components/AuthForm";
import type { AuthMode } from "./components/AuthForm";
import { Notice } from "./components/Notice";
import { UsersPanel } from "./components/UsersPanel";
import type { Banner, User } from "./types/user";
import { LanguageSwitcher } from "./components/LanguageSwitcher";
import { BrandLogo } from "./components/BrandLogo";
import { initialLanguage, translate } from "./i18n";

type AuthState = "checking" | "guest" | "authenticated";
const appTitle = "Members";

function navigate(path: string) {
  if (window.location.pathname !== path || window.location.search) {
    window.history.replaceState(null, "", path);
  }
}

export default function App() {
  const [auth, setAuth] = useState<AuthState>("checking");
  const [mode, setMode] = useState<AuthMode>(() =>
    window.location.pathname === "/register" ? "register" : "login");
  const [language, setLanguage] = useState(initialLanguage);
  const [users, setUsers] = useState<User[]>([]);
  const [busy, setBusy] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [verificationBanner, setVerificationBanner] = useState<Banner | null>(null);
  const [verification] = useState(() => window.location.pathname === "/verify-email"
    ? { token: new URLSearchParams(window.location.search).get("token") }
    : null);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = appTitle;
    try {
      localStorage.setItem("task5-language", language);
    } catch {
      // note: Keep language switching usable when browser storage is unavailable.
    }
  }, [language]);

  const refreshUsers = useCallback(async (signal?: AbortSignal) => {
    const result = await apiRequest<{ users: User[] }>("/api/users", { signal });
    if (signal?.aborted) return;
    setUsers(result.users);
    setAuth("authenticated");
    navigate("/");
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const registrationRoute = window.location.pathname === "/register";
    function sessionEnded() {
      setUsers([]);
      setAuth("guest");
      setMode("login");
      setBanner({ kind: "danger", text: "Your session is unavailable or has ended. Please sign in to continue." });
      navigate("/login");
    }

    window.addEventListener(unauthorizedEvent, sessionEnded);
    async function initialize() {
      if (verification) {
        // important: Remove the verification token from browser history before making requests.
        navigate("/login");
        if (!verification.token) {
          setVerificationBanner({ kind: "danger", text: "Verification failed: the link is missing a token." });
        } else {
          try {
            await apiRequest(`/api/auth/verify-email?token=${encodeURIComponent(verification.token)}`,
              { signal: controller.signal }, true);
            if (!controller.signal.aborted) {
              setVerificationBanner({ kind: "success", text: "Verification processed. Eligible unverified accounts are now active." });
            }
          } catch (error) {
            if (!controller.signal.aborted) {
              setVerificationBanner({ kind: "danger", text: `Verification failed: ${errorMessage(error)}` });
            }
          }
        }
      }
      if (controller.signal.aborted) return;
      try {
        const session = await apiRequest<{ authenticated: boolean }>("/api/auth/session",
          { signal: controller.signal }, true);
        if (controller.signal.aborted) return;
        if (!session.authenticated) {
          setAuth("guest");
          if (registrationRoute) {
            setMode("register");
          } else if (!verification && window.location.pathname !== "/login") {
            setBanner({ kind: "danger", text: "Your session is unavailable or has ended. Please sign in to continue." });
            navigate("/login");
          }
          return;
        }
        await refreshUsers(controller.signal);
      } catch (error) {
        if (!controller.signal.aborted && !isUnauthorized(error)) {
          setAuth("guest");
          setBanner({ kind: "danger", text: errorMessage(error) });
          navigate("/login");
        }
      }
    }
    void initialize();
    return () => {
      controller.abort();
      window.removeEventListener(unauthorizedEvent, sessionEnded);
    };
  }, [refreshUsers, verification]);

  function changeMode(next: AuthMode) {
    setMode(next);
    setBanner(null);
    setVerificationBanner(null);
    navigate(next === "login" ? "/login" : "/register");
  }

  function changeLanguage(next: typeof language) {
    setLanguage(next);
  }

  async function submitAuth(currentMode: AuthMode, name: string, email: string, password: string) {
    setBusy(true);
    setBanner(null);
    setVerificationBanner(null);
    let loggedIn = false;
    try {
      if (currentMode === "register") {
        const result = await apiRequest<{ message: string }>("/api/auth/register", {
          method: "POST", body: JSON.stringify({ name, email, password }),
        }, true);
        setMode("login");
        navigate("/login");
        setBanner({ kind: "success", text: result.message });
      } else {
        await apiRequest("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }, true);
        loggedIn = true;
        await refreshUsers();
        setBanner({ kind: "success", text: "Signed in successfully." });
      }
    } catch (error) {
      // note: A protected 401 already displays the session-expired message.
      if (!loggedIn || !isUnauthorized(error)) setBanner({ kind: "danger", text: errorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    try {
      await apiRequest("/api/auth/logout", { method: "POST" });
      setUsers([]);
      setAuth("guest");
      setMode("login");
      setVerificationBanner(null);
      setBanner({ kind: "info", text: "You have signed out." });
      navigate("/login");
    } catch (error) {
      if (!isUnauthorized(error)) setBanner({ kind: "danger", text: errorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`app-shell ${auth === "authenticated" ? "dashboard-shell" : "auth-shell"}`}>
      {auth !== "authenticated" ? (
        <>
          <header className="auth-header"><LanguageSwitcher language={language} onChange={changeLanguage} /></header>
          <main className="auth-layout">
            <section className="auth-welcome" aria-label={translate(language, "brandAccessible")}>
              <BrandLogo className="auth-brand" />
              <div className="welcome-copy">
                <div className="eyebrow">{translate(language, "authEyebrow")}</div>
                <h1>{translate(language, "welcomeHeading")}</h1>
                <p>{translate(language, "welcomeSubtitle")}</p>
              </div>
              <div className="welcome-caption">MEMBERS<span>.</span></div>
            </section>
            <section className="auth-main" aria-label={translate(language, "accessEyebrow")}>
              <BrandLogo className="auth-main-mobile-brand" />
              {auth === "checking" && <p className="checking-session" role="status">{translate(language, "checkingSession")}</p>}
              {auth === "guest" && <AuthForm mode={mode} busy={busy} language={language}
                banner={banner} verification={verificationBanner} onModeChange={changeMode}
                onSubmit={submitAuth}
                onGoogleClick={() => setBanner({ kind: "info", text: "Google sign-in is not configured yet. Use your email and password instead." })} />}
            </section>
          </main>
          <footer className="auth-footer">{translate(language, "footer")}</footer>
        </>
      ) : (
        <>
          <header className="app-header">
            <div className="header-inner">
              <BrandLogo className="header-brand" />
              <div className="header-actions">
                <LanguageSwitcher language={language} onChange={changeLanguage} />
                <button type="button" className="btn signout-button" onClick={() => void logout()} disabled={busy || actionBusy}>
                  {translate(language, "signOut")}
                </button>
              </div>
            </div>
          </header>
          <main className="main-content">
            <Notice banner={banner} verification={verificationBanner} language={language} />
            <UsersPanel users={users} onRefresh={refreshUsers} language={language}
              onBanner={setBanner} onBusyChange={setActionBusy} />
          </main>
          <footer className="app-footer">{translate(language, "footer")}</footer>
        </>
      )}
    </div>
  );
}
