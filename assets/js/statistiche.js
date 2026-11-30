/* Il tag Analytics viene richiesto soltanto a consenso già espresso. */
(function () {
  'use strict';
  var preferenze = document.querySelector('[data-statistiche-preferenze]');
  var pannello = document.getElementById('preferenze-statistiche');
  var titolo = document.getElementById('statistiche-titolo');
  var chiave = 'effinge-statistiche-v1';
  var idGA4 = 'G-EK905T9Y8W';
  var disabilitaGA4 = 'ga-disable-' + idGA4;
  var caricato = false;

  function leggiScelta() {
    try { return localStorage.getItem(chiave); } catch (errore) { return null; }
  }

  function mostra(visibile) {
    pannello.hidden = !visibile;
    preferenze.setAttribute('aria-expanded', String(visibile));
  }

  function avvia() {
    if (caricato) return;
    caricato = true;
    window[disabilitaGA4] = false;
    var dati = window.dataLayer = window.dataLayer || [];
    function gtag() { dati.push(arguments); }
    gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    gtag('consent', 'update', { analytics_storage: 'granted' });
    var debug = new URLSearchParams(location.search).get('debug-ga') === '1';
    var configurazione = {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: location.origin + location.pathname
    };
    if (debug) configurazione.send_page_view = false;
    gtag('set', configurazione);
    gtag('js', new Date());
    gtag('config', idGA4);
    // In debug la visita esplicita sostituisce quella automatica del tag Google.
    if (debug) gtag('event', 'page_view', { debug_mode: true, send_to: idGA4 });
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + idGA4;
    document.head.appendChild(script);
  }

  function ferma() {
    window[disabilitaGA4] = true;
    document.cookie.split(';').forEach(function (cookie) {
      var nome = cookie.split('=')[0].trim();
      if (!/^_ga(?:_|$)/.test(nome)) return;
      var scaduto = nome + '=; Max-Age=0; Path=/';
      document.cookie = scaduto;
      if (/(^|\.)effinge\.it$/.test(location.hostname)) document.cookie = scaduto + '; Domain=effinge.it';
    });
    // Riparte con la scelta salvata, senza il codice Google già eseguito.
    if (caricato) location.reload();
  }

  function applica(scelta) {
    mostra(scelta !== 'si' && scelta !== 'no');
    if (scelta === 'si') avvia();
    else if (scelta === 'no' || caricato) ferma();
  }

  preferenze.hidden = false;
  preferenze.addEventListener('click', function () {
    mostra(pannello.hidden);
    if (!pannello.hidden) titolo.focus();
  });
  pannello.addEventListener('keydown', function (evento) {
    if (evento.key !== 'Escape') return;
    mostra(false);
    preferenze.focus();
  });
  pannello.querySelectorAll('[data-statistiche-scelta]').forEach(function (bottone) {
    bottone.addEventListener('click', function () {
      var scelta = bottone.dataset.statisticheScelta;
      try { localStorage.setItem(chiave, scelta); } catch (errore) {}
      applica(scelta);
    });
  });
  addEventListener('storage', function (evento) {
    if (evento.key === chiave || evento.key === null) applica(leggiScelta());
  });
  addEventListener('pageshow', function (evento) {
    if (evento.persisted) applica(leggiScelta());
  });
  applica(leggiScelta());
})();
