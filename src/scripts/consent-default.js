// Google Consent Mode v2: tudo negado até a pessoa escolher; a escolha salva em `vtg_consent` é reaplicada a cada página.
// Roda antes do GTM. As tags do container só respeitam isso se tiverem "Consent Settings" configurados no GTM.
(function () {
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
var granted = function (on) { return on ? "granted" : "denied"; };
var signals = function (v) {
  return {
    functionality_storage: granted(v.functional),
    personalization_storage: granted(v.functional),
    analytics_storage: granted(v.analytics || v.performance),
    ad_storage: granted(v.advertisement),
    ad_user_data: granted(v.advertisement),
    ad_personalization: granted(v.advertisement),
  };
};
gtag("consent", "default", Object.assign(signals({}), { security_storage: "granted", wait_for_update: 500 }));
var m = document.cookie.match(/(?:^|; )vtg_consent=([^;]*)/);
if (m) { try { gtag("consent", "update", signals(JSON.parse(decodeURIComponent(m[1])))); } catch (e) {} }
window.vtgConsentUpdate = function (v) {
  gtag("consent", "update", signals(v));
  dataLayer.push({ event: "cookie_consent_update", cookie_consent: v });
};
})();
