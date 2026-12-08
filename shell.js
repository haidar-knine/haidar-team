/* HAIDAR TEAM install shell (KNINE Unit). Opens the real Apps Script app.
   - Phones and tablets: the app is opened as a normal full page (top-level), never inside a frame. Mobile browsers
     (iOS Safari above all) block third-party cookies/storage in frames and ask for location permission again, so a frame is unreliable there.
   - Laptops/desktops: framed full-screen (works there). Admin without a saved admin link opens top-level so Google sign-in works.
   The shell grants no access: sign-in and permissions stay in Apps Script. Personal links live only on this device. */
(function () {
  'use strict';
  var V = document.body.getAttribute('data-variant') === 'admin' ? 'admin' : 'team';
  var EXEC = (window.HT_CONFIG && window.HT_CONFIG.execUrl) || '';
  var KEY = 'ht_link_' + V, $ = function (id) { return document.getElementById(id); };
  var RE = /^https:\/\/script\.google\.com\/(a\/[^/]+\/)?macros\/s\/[A-Za-z0-9_-]+\/exec(\?[^#\s]*)?$/;
  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function set(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }
  function show(id) { ['setup', 'fallback', 'offline', 'launch'].forEach(function (x) { $(x).hidden = x !== id; }); }
  function isMobile() {
    if (/[?&]frame=1/.test(location.search)) return false;
    if (/[?&]top=1/.test(location.search)) return true;
    var ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod|Android|Mobile|Silk|Opera Mini/i.test(ua)) return true;
    if (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) return true; // iPadOS reports as a Mac
    return false;
  }
  function backNav() { try { var n = performance.getEntriesByType('navigation')[0]; return !!n && n.type === 'back_forward'; } catch (e) { return false; } }
  function useFrame() { return !isMobile() && (V === 'team' || !!(get(KEY) && valid(get(KEY)))); }
  function hideSplash() { var s = $('splash'); s.classList.add('out'); setTimeout(function () { s.hidden = true; }, 320); }
  function param(u, k) { var m = String(u).match(new RegExp('[?&]' + k + '=([^&#]*)')); return m ? decodeURIComponent(m[1]) : ''; }
  function valid(u) { if (!RE.test(u)) return false; var admin = param(u, 'view') === 'admin'; return V === 'admin' ? true : !admin; }
  function target() {
    var saved = get(KEY);
    if (saved && valid(saved)) return V === 'admin' && param(saved, 'view') !== 'admin' ? saved + (saved.indexOf('?') > -1 ? '&' : '?') + 'view=admin' : saved;
    return EXEC + (V === 'admin' ? '?view=admin' : '');
  }
  // A link can be handed over in the hash (#k=TOKEN), which never reaches any server, then it is stored on this device only.
  (function fromHash() {
    var m = location.hash.match(/[#&]k=([A-Za-z0-9_-]{16,200})/);
    if (m && EXEC) { set(KEY, EXEC + '?' + (V === 'admin' ? 'view=admin&' : '') + 'k=' + m[1]); }
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  })();
  var timer = null, loaded = false;
  function probe() { // navigator.onLine is not reliable on every phone, so check that Google is reachable first
    if (!navigator.onLine) return Promise.resolve(false);
    return new Promise(function (res) {
      var done = false, t = setTimeout(function () { if (!done) { done = true; res(false); } }, 7000);
      fetch('https://www.gstatic.com/generate_204', { mode: 'no-cors', cache: 'no-store' }).then(function () { if (!done) { done = true; clearTimeout(t); res(true); } }, function () { if (!done) { done = true; clearTimeout(t); res(false); } });
    });
  }
  function open() { probe().then(function (ok) { if (!ok) { hideSplash(); show('offline'); return; } load(); }); }
  function setLinks() { var url = target(); ['openb', 'openb2', 'openb3'].forEach(function (i) { if ($(i)) $(i).href = url; }); return url; }
  function launch(auto) { // top-level: the app opens as a normal page, so sign-in, storage and location work as in the browser
    var url = setLinks(); show('launch');
    var lt = $('launchTxt'); if (lt) lt.textContent = get(KEY) ? 'Opening your HAIDAR TEAM\u2026' : 'Opening HAIDAR TEAM\u2026';
    if (auto) { hideSplash(); setTimeout(function () { location.assign(url); }, 150); } else { hideSplash(); if (lt) lt.textContent = 'Tap the button to open the app.'; }
  }
  function load() {
    if (!useFrame()) { launch(!backNav() && !/[?&]stay=1/.test(location.search)); return; }
    show(null); loaded = false;
    var f = $('app'), url = setLinks();
    f.onload = function () { loaded = true; clearTimeout(timer); setTimeout(hideSplash, 250); };
    f.src = url;
    clearTimeout(timer);
    timer = setTimeout(function () { if (!loaded) { hideSplash(); show('fallback'); } }, 20000);
  }
  function setup() {
    hideSplash(); show('setup');
    $('linkIn').value = get(KEY);
  }
  $('saveLink').onclick = function () {
    var u = $('linkIn').value.trim();
    if (u && !valid(u)) { $('linkErr').textContent = V === 'admin' ? 'Paste the HAIDAR TEAM link that starts with https://script.google.com/macros/s/' : 'Paste your personal HAIDAR TEAM link (not an admin link).'; return; }
    set(KEY, u); set('ht_setup_' + V, '1'); $('linkErr').textContent = ''; $('splash').hidden = false; $('splash').classList.remove('out'); open();
  };
  $('skip').onclick = function () { set('ht_setup_' + V, '1'); $('splash').hidden = false; $('splash').classList.remove('out'); open(); };
  $('retry').onclick = $('retry2').onclick = function () { $('splash').hidden = false; $('splash').classList.remove('out'); open(); };
  $('change').onclick = $('change2').onclick = setup;
  window.addEventListener('online', function () { if (!$('offline').hidden) open(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted && isMobile()) { $('splash').hidden = true; launch(false); } });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
  if (/[?&]setup=1/.test(location.search) || !get('ht_setup_' + V)) setTimeout(setup, 600); else open();
  window.HTShell = { target: target, valid: valid, isMobile: isMobile };
})();
