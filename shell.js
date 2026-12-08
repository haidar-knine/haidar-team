/* HAIDAR TEAM install shell. Opens the real Apps Script app full-screen in an iframe.
   The shell grants no access: sign-in and permissions stay in Apps Script. Personal links live only on this device. */
(function () {
  'use strict';
  var V = document.body.getAttribute('data-variant') === 'admin' ? 'admin' : 'team';
  var EXEC = (window.HT_CONFIG && window.HT_CONFIG.execUrl) || '';
  var KEY = 'ht_link_' + V, $ = function (id) { return document.getElementById(id); };
  var RE = /^https:\/\/script\.google\.com\/(a\/[^/]+\/)?macros\/s\/[A-Za-z0-9_-]+\/exec(\?[^#\s]*)?$/;
  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function set(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }
  function show(id) { ['setup', 'fallback', 'offline'].forEach(function (x) { $(x).hidden = x !== id; }); }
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
  function load() {
    show(null); loaded = false;
    var f = $('app'), url = target();
    $('openb').href = url; $('openb2').href = url;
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
  $('change').onclick = setup;
  window.addEventListener('online', function () { if (!$('offline').hidden) open(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
  if (/[?&]setup=1/.test(location.search) || !get('ht_setup_' + V)) setTimeout(setup, 600); else open();
  window.HTShell = { target: target, valid: valid };
})();
