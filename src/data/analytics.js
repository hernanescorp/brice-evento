export const measurementId = "G-1FZWVCH353";
export const consentKey = "miriart-cookie-consent-v1";
const consentLifetime = 365 * 24 * 60 * 60 * 1000;
const disableKey = `ga-disable-${measurementId}`;
const publicPages = new Set(["/", "/servicios", "/encargos", "/obras", "/sobre-mi", "/contacto", "/aviso-legal", "/privacidad", "/cookies"]);
const deniedConsent = {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
};

let initialized = false;
let enabled = false;
let previousPage = "";
let expiresAt = 0;

export function readCookieConsent() {
  try {
    const saved = JSON.parse(localStorage.getItem(consentKey));
    if (typeof saved?.analytics === "boolean" && saved.expiresAt > Date.now()) return saved;
  } catch {
    // Visitors can still choose for this page when storage is disabled.
  }
  return null;
}

export function saveCookieConsent(analytics) {
  const consent = { analytics, expiresAt: Date.now() + consentLifetime };
  try {
    localStorage.setItem(consentKey, JSON.stringify(consent));
  } catch {
    // The preference remains in memory until the page is closed.
  }
  if (!analytics) stopAnalytics(true);
  return consent;
}

function clearAnalyticsCookies() {
  const names = document.cookie.split(";").map((cookie) => cookie.split("=")[0].trim());
  for (const name of names) {
    if (name !== "_ga" && !name.startsWith("_ga_")) continue;
    const expired = `${name}=; Max-Age=0; Path=/`;
    document.cookie = expired;
    document.cookie = `${expired}; Domain=${window.location.hostname}`;
    if (window.location.hostname.endsWith(".miriartstudio.com")) {
      document.cookie = `${expired}; Domain=miriartstudio.com`;
    }
  }
}

function stopAnalytics(clearCookies) {
  enabled = false;
  expiresAt = 0;
  previousPage = "";
  window[disableKey] = true;
  if (clearCookies) {
    if (initialized) window.gtag("consent", "update", deniedConsent);
    clearAnalyticsCookies();
  }
}

function pageUrl(pathname) {
  return `${window.location.origin}${pathname}`;
}

function initialReferrer() {
  try {
    return new URL(document.referrer).origin;
  } catch {
    return "";
  }
}

export function syncAnalytics(consent, pathname) {
  if (!consent?.analytics || consent.expiresAt <= Date.now()) {
    stopAnalytics(true);
    return;
  }
  const pagePath = pathname.toLowerCase().replace(/\/$/, "") || "/";
  const productionHost = ["miriartstudio.com", "www.miriartstudio.com"].includes(window.location.hostname);
  if (!productionHost || !publicPages.has(pagePath)) {
    stopAnalytics(false);
    return;
  }

  window[disableKey] = false;
  const reenabled = !enabled;
  enabled = true;
  expiresAt = consent.expiresAt;
  const location = pageUrl(pagePath);
  const referrer = previousPage || initialReferrer();
  const grantedConsent = { ...deniedConsent, analytics_storage: "granted" };

  if (!initialized) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", deniedConsent);
    window.gtag("consent", "update", grantedConsent);
    window.gtag("js", new Date());
    window.gtag("config", measurementId, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: 365 * 24 * 60 * 60,
      cookie_update: false,
      page_location: location,
      page_referrer: referrer,
    });

    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.appendChild(script);
    initialized = true;
  } else if (reenabled) {
    window.gtag("consent", "update", grantedConsent);
  }

  if (previousPage === location) return;
  const page = { page_location: location, page_referrer: referrer, page_title: document.title };
  window.gtag("set", page);
  window.gtag("event", "page_view", { ...page, send_to: measurementId });
  previousPage = location;
}

export function trackContactSuccess() {
  const path = window.location.pathname.toLowerCase().replace(/\/$/, "");
  if (!enabled || window[disableKey] || expiresAt <= Date.now() || path !== "/contacto") return;
  window.gtag("event", "generate_lead", { send_to: measurementId });
}
