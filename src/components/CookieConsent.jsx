import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { consentKey, readCookieConsent, saveCookieConsent, syncAnalytics } from "../data/analytics";
import "./CookieConsent.css";

export default function CookieConsent({ settingsOpen, setSettingsOpen }) {
  const { pathname } = useLocation();
  const [consent, setConsent] = useState(readCookieConsent);

  useEffect(() => {
    syncAnalytics(consent, pathname);
  }, [consent, pathname]);

  useEffect(() => {
    function syncStorage(event) {
      if (event.key === consentKey || event.key === null) setConsent(readCookieConsent());
    }
    window.addEventListener("storage", syncStorage);
    return () => window.removeEventListener("storage", syncStorage);
  }, []);

  useEffect(() => {
    if (!consent) return;
    const timeout = window.setInterval(() => {
      if (consent.expiresAt <= Date.now()) setConsent(null);
    }, 60_000);
    return () => window.clearInterval(timeout);
  }, [consent]);

  function choose(analytics) {
    setConsent(saveCookieConsent(analytics));
    setSettingsOpen(false);
  }

  if (!settingsOpen && (consent || pathname === "/admin")) return null;

  return (
    <aside className="cookie-consent" aria-labelledby="cookie-consent-title">
      <h2 id="cookie-consent-title">Tu privacidad</h2>
      <p>
        Utilizamos tecnología necesaria para el funcionamiento de la web. Con tu permiso,
        Google Analytics nos ayuda a conocer las visitas y mejorar Miriart Studio.
        Puedes aceptar o rechazar estas cookies y cambiar tu elección en cualquier momento.
        Consulta nuestra <Link to="/cookies">política de cookies</Link>.
      </p>
      <div className="cookie-consent__actions">
        <button type="button" onClick={() => choose(false)}>Rechazar cookies</button>
        <button type="button" onClick={() => choose(true)}>Aceptar cookies</button>
        <button type="button" aria-expanded={settingsOpen} aria-controls="cookie-consent-options" onClick={() => setSettingsOpen(!settingsOpen)}>
          Configurar
        </button>
      </div>
      {settingsOpen && (
        <form id="cookie-consent-options" onSubmit={(event) => {
          event.preventDefault();
          choose(new FormData(event.currentTarget).has("analytics"));
        }}>
          <label>
            <input type="checkbox" checked disabled />
            <span>Cookies técnicas (siempre activas)</span>
          </label>
          <label>
            <input type="checkbox" name="analytics" defaultChecked={consent?.analytics ?? false} />
            <span>Cookies de medición (Google Analytics)</span>
          </label>
          <button type="submit">Guardar preferencias</button>
        </form>
      )}
    </aside>
  );
}
