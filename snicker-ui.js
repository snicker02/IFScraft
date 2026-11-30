/*!
 * snicker-ui.js v1.0.1 — shared UI helpers for Brad Stefanov (snicker02) apps
 * MIT License — Copyright (c) 2026 Brad Stefanov (snicker02)
 *
 * 1. UI themes (Default / Dark / Grey / Midnight / Light / Sepia / Contrast).
 *    Works on any app without per-app CSS: it remaps the colours in the page's
 *    own stylesheets (never canvases, images, video or inline swatch styles).
 *    The choice is stored once for the whole snicker02.github.io origin, so
 *    picking a theme in one app applies it in all of them.
 * 2. Export naming. Every image or video download (png/jpg/webp/gif/bmp/tif/
 *    avif, webm/mp4/mov/m4v/mkv) is renamed to "<App> YYMMDDHHmm.<ext>", e.g. "Campfire 2611292342.png".
 *    Several exports in the same minute get " 2", " 3"... appended.
 *
 * Per-app hooks (all optional):
 *   <meta name="application-name" content="Campfire">  app name for files
 *   any element with [data-snicker-theme]                  picker is placed inside it
 *   any element with [data-theme-keep]                     its inline colours are never touched
 *   a CSS rule containing  --theme-keep: 1;                that rule is never remapped
 *   SnickerUI.fileName('png')  /  SnickerUI.setTheme('grey')  /  SnickerUI.themes
 */
(function () {
  'use strict';
  if (window.SnickerUI) return;

  var KEY = 'snicker02.theme';
  var THEMES = [
    // pol: polarity of the theme (dark or light UI). bg / fg: ends of the neutral ramp.
    // lo / hi: what part of the ramp the app's darkest / lightest neutral lands on.
    { id: 'default',  label: 'Default' },
    { id: 'dark',     label: 'Dark',     pol: 'dark',  bg: [10, 10, 12],   fg: [236, 236, 240], lo: 0,    hi: 1 },
    { id: 'grey',     label: 'Grey',     pol: 'dark',  bg: [46, 48, 52],   fg: [246, 246, 248], lo: 0.04, hi: 1 },
    { id: 'midnight', label: 'Midnight', pol: 'dark',  bg: [6, 10, 26],    fg: [222, 230, 255], lo: 0,    hi: 1 },
    { id: 'light',    label: 'Light',    pol: 'light', bg: [250, 250, 251], fg: [20, 20, 24],   lo: 0,    hi: 1 },
    { id: 'sepia',    label: 'Sepia',    pol: 'light', bg: [244, 236, 218], fg: [43, 33, 22],   lo: 0,    hi: 1 },
    { id: 'contrast', label: 'Contrast', pol: 'dark',  bg: [0, 0, 0],      fg: [255, 255, 255], lo: 0,    hi: 1, hc: true }
  ];
  var byId = {}; THEMES.forEach(function (t) { byId[t.id] = t; });

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  var current = byId[store(KEY)] ? store(KEY) : 'default';

  /* ---------------- colour maths ---------------- */
  var NAMED = { white: [255, 255, 255], black: [0, 0, 0], gray: [128, 128, 128], grey: [128, 128, 128],
    silver: [192, 192, 192], whitesmoke: [245, 245, 245], gainsboro: [220, 220, 220], lightgray: [211, 211, 211],
    lightgrey: [211, 211, 211], darkgray: [169, 169, 169], darkgrey: [169, 169, 169], dimgray: [105, 105, 105], dimgrey: [105, 105, 105] };
  var COLOR_RE = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|(?:rgba?|hsla?)\([^()]*\)|\b(?:white|black|gr[ae]y|silver|whitesmoke|gainsboro|light-?gr[ae]y|lightgr[ae]y|darkgr[ae]y|dimgr[ae]y)\b/gi;

  function num(s, scale) { s = s.trim(); return /%$/.test(s) ? parseFloat(s) / 100 * scale : parseFloat(s); }
  function hsl2rgb(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360;
    function f(n) { var k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }
    return [f(0) * 255, f(8) * 255, f(4) * 255];
  }
  function parse(tok) {
    var t = tok.toLowerCase(), m, a = 1;
    if (t[0] === '#') {
      var h = t.slice(1);
      if (h.length <= 4) h = h.split('').map(function (c) { return c + c; }).join('');
      var v = [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); });
      if (h.length === 8) a = parseInt(h.substr(6, 2), 16) / 255;
      return { rgb: v, a: a };
    }
    if ((m = /^(rgba?|hsla?)\((.*)\)$/.exec(t))) {
      if (/var\(|calc\(|from /.test(m[2])) return null;
      var parts = m[2].split(/[\s,\/]+/).filter(Boolean);
      if (parts.length < 3) return null;
      if (parts.length > 3) a = num(parts[3], 1);
      if (m[1][0] === 'r') return { rgb: [num(parts[0], 255), num(parts[1], 255), num(parts[2], 255)], a: a };
      return { rgb: hsl2rgb(parseFloat(parts[0]), num(parts[1], 1), num(parts[2], 1)), a: a };
    }
    var n = NAMED[t.replace('-', '')];
    return n ? { rgb: n.slice(), a: 1 } : null;
  }
  function toHsl(c) {
    var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
    return { h: h, s: s, l: l, chroma: d };
  }
  function luma(c) { return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function fmt(c, a) {
    var r = Math.round(Math.max(0, Math.min(255, c[0]))), g = Math.round(Math.max(0, Math.min(255, c[1]))), b = Math.round(Math.max(0, Math.min(255, c[2])));
    return a >= 1 ? 'rgb(' + r + ', ' + g + ', ' + b + ')' : 'rgba(' + r + ', ' + g + ', ' + b + ', ' + (+a.toFixed(3)) + ')';
  }

  var srcPol = null; // polarity of the app's own UI ('dark' | 'light')

  function mapColor(tok, th) {
    var p = parse(tok); if (!p) return tok;
    var hs = toHsl(p.rgb), flip = th.pol !== srcPol;
    if (hs.chroma < 0.16) {                               // neutral / lightly tinted: put it on the theme ramp
      var t = luma(p.rgb); if (srcPol === 'light') t = 1 - t;   // t = distance from the app's own background
      if (th.hc) t = t < 0.32 ? 0 : t > 0.55 ? 1 : (t - 0.32) / 0.23;
      t = th.lo + (th.hi - th.lo) * Math.pow(t, th.pol === 'dark' ? 1 : 1.15);
      return fmt(mix(th.bg, th.fg, t), p.a);
    }
    // accent: keep hue and saturation, make lightness work on the new background
    var l = hs.l;
    if (flip) l = 1 - l;
    if (th.pol === 'light') l = Math.min(l, 0.46); else l = Math.max(l, th.hc ? 0.6 : 0.5);
    var s = th.hc ? Math.min(1, hs.s * 1.2) : hs.s;
    if (th.id === 'sepia') s *= 0.8;
    return fmt(hsl2rgb(hs.h, s, l), p.a);
  }
  function mapValue(val, th) {
    var toks = val.match(COLOR_RE); if (!toks) return val;
    if (toks.length >= 3) {                               // leave hue ramps / rainbow tracks / palette gradients alone
      var hues = toks.map(parse).filter(function (p) { return p && toHsl(p.rgb).chroma > 0.3; }).map(function (p) { return Math.round(toHsl(p.rgb).h / 40); });
      if (hues.filter(function (h, i) { return hues.indexOf(h) === i; }).length >= 3) return val;
    }
    return val.replace(COLOR_RE, function (m) { return mapColor(m, th); });
  }

  /* ---------------- stylesheet remapping ---------------- */
  var orig = new WeakMap();   // CSSStyleDeclaration -> [[prop, value, priority], ...] (only props containing colours)
  var seen = [];              // declarations we know about, for restore

  function collect(rules, out) {
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      if (r.style && !orig.has(r.style)) {
        var st = r.style, list = [];
        if (st.getPropertyValue('--theme-keep').trim() === '') {
          for (var j = 0; j < st.length; j++) {
            var p = st[j], v = st.getPropertyValue(p);
            COLOR_RE.lastIndex = 0;
            if (v && COLOR_RE.test(v)) list.push([p, v, st.getPropertyPriority(p)]);
          }
        }
        orig.set(st, list); if (list.length) seen.push(st);
      }
      try { if (r.cssRules) collect(r.cssRules, out); } catch (e) {}
    }
  }
  function scan() {
    for (var i = 0; i < document.styleSheets.length; i++) {
      var sh = document.styleSheets[i];
      if (sh.ownerNode && sh.ownerNode.id === 'snicker-ui-style') continue;
      try { collect(sh.cssRules, seen); } catch (e) { /* cross-origin sheet */ }
    }
  }
  function detectPolarity() {
    if (srcPol) return;
    var el = [document.body, document.documentElement], c = null;
    for (var i = 0; i < el.length && !c; i++) {
      if (!el[i]) continue;
      var p = parse(getComputedStyle(el[i]).backgroundColor.replace(/\s+/g, ' '));
      if (p && p.a > 0.05) c = p.rgb;
    }
    if (!c && document.body) {     // full-bleed layouts: sample the biggest top-level child
      var kids = document.body.children, best = null, area = 0;
      for (var k = 0; k < kids.length; k++) { var b = kids[k].getBoundingClientRect(); if (b.width * b.height > area) { area = b.width * b.height; best = kids[k]; } }
      if (best) { var q = parse(getComputedStyle(best).backgroundColor); if (q && q.a > 0.05) c = q.rgb; }
    }
    if (!c && !document.body) return;   // too early; try again later
    srcPol = c && luma(c) > 0.5 ? 'light' : (c ? 'dark' : 'light');
  }
  function apply() {
    detectPolarity(); if (!srcPol) return;
    scan();
    var th = byId[current];
    for (var i = 0; i < seen.length; i++) {
      var st = seen[i], list = orig.get(st);
      for (var j = 0; j < list.length; j++) {
        var d = list[j], v = th.pol ? mapValue(d[1], th) : d[1];
        if (st.getPropertyValue(d[0]) !== v) st.setProperty(d[0], v, d[2]);
      }
    }
    var de = document.documentElement;
    de.setAttribute('data-ui-theme', current);
    de.style.colorScheme = th.pol || '';
    paintPicker();
  }

  /* ---------------- picker ---------------- */
  var css = '' +
    '#snicker-theme{--theme-keep:1;position:fixed;left:8px;bottom:calc(8px + env(safe-area-inset-bottom));z-index:2147483000;font:12px/1.2 system-ui,sans-serif}' +
    '#snicker-theme.slot{position:relative;left:auto;bottom:auto;z-index:auto;display:inline-block}' +
    '#snicker-theme>button{--theme-keep:1;width:26px;height:26px;border-radius:50%;border:1px solid rgba(128,128,128,.55);background:rgba(20,20,22,.55);color:#fff;cursor:pointer;opacity:.55;padding:0;font-size:14px;line-height:24px;backdrop-filter:blur(4px)}' +
    '#snicker-theme>button:hover,#snicker-theme.open>button{opacity:1}' +
    '#snicker-theme .menu{--theme-keep:1;display:none;position:absolute;left:0;bottom:32px;min-width:120px;background:#1b1b1e;border:1px solid #444;border-radius:8px;padding:4px;box-shadow:0 6px 24px rgba(0,0,0,.45)}' +
    '#snicker-theme.slot .menu{bottom:auto;top:30px}' +
    '#snicker-theme.open .menu{display:block}' +
    '#snicker-theme .menu div{--theme-keep:1;padding:6px 8px;border-radius:5px;cursor:pointer;color:#ddd;display:flex;align-items:center;gap:8px;white-space:nowrap}' +
    '#snicker-theme .menu div:hover{background:#2c2c31}' +
    '#snicker-theme .menu div.on{background:#3a3a42;color:#fff}' +
    '#snicker-theme .sw{--theme-keep:1;width:14px;height:14px;border-radius:3px;border:1px solid #666;flex:none}' +
    '#snicker-theme .t{--theme-keep:1;padding:4px 8px 6px;color:#888;font-size:11px}' +
    'body.tabbed #snicker-theme:not(.slot){left:0;top:30%;bottom:auto}' +
    'body.tabbed #snicker-theme:not(.slot)>button{border-radius:0 14px 14px 0;border-left:0;width:22px}' +
    'body.tabbed #snicker-theme:not(.slot) .menu{bottom:auto;top:0;left:26px}' +
    '@media (pointer:coarse){#snicker-theme>button{width:32px;height:32px;line-height:30px}#snicker-theme .menu div{padding:10px 10px}}' +
    '@media print{#snicker-theme{display:none}}';
  var root = null;
  function swatch(t) {
    if (!t.pol) return 'linear-gradient(135deg,#111 50%,#bbb 50%)';
    var c = function (v) { return 'rgb(' + v.join(',') + ')'; };
    return 'linear-gradient(135deg,' + c(t.bg) + ' 55%,' + c(t.fg) + ' 55%)';
  }
  function buildPicker() {
    if (root || !document.body) return;
    var s = document.createElement('style'); s.id = 'snicker-ui-style'; s.textContent = css; document.head.appendChild(s);
    root = document.createElement('div'); root.id = 'snicker-theme'; root.setAttribute('data-theme-keep', '');
    var html = '<button type="button" title="UI theme" aria-label="UI theme">◐</button><div class="menu" role="menu"><div class="t">UI theme</div>';
    THEMES.forEach(function (t) { html += '<div role="menuitemradio" data-id="' + t.id + '"><span class="sw" style="background:' + swatch(t) + '"></span>' + t.label + '</div>'; });
    root.innerHTML = html + '</div>';
    var slot = document.querySelector('[data-snicker-theme]');
    if (slot) { root.classList.add('slot'); slot.appendChild(root); } else document.body.appendChild(root);
    root.firstChild.addEventListener('click', function (e) { e.stopPropagation(); root.classList.toggle('open'); });
    root.querySelector('.menu').addEventListener('click', function (e) {
      var d = e.target.closest('[data-id]'); if (!d) return; e.stopPropagation(); setTheme(d.getAttribute('data-id')); root.classList.remove('open');
    });
    document.addEventListener('pointerdown', function (e) { if (root && !root.contains(e.target)) root.classList.remove('open'); }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root) root.classList.remove('open'); });
    paintPicker();
  }
  function paintPicker() {
    if (!root) return;
    var ds = root.querySelectorAll('[data-id]');
    for (var i = 0; i < ds.length; i++) ds[i].classList.toggle('on', ds[i].getAttribute('data-id') === current);
  }
  function setTheme(id) {
    if (!byId[id]) return;
    current = id; store(KEY, id); apply();
    try { window.dispatchEvent(new CustomEvent('snicker-theme', { detail: { theme: id } })); } catch (e) {}
  }

  /* ---------------- export naming ---------------- */
  var IMG_EXT = /\.(png|jpe?g|webp|gif|bmp|tiff?|avif|webm|mp4|mov|m4v|mkv)$/i;
  function appName() {
    var m = document.querySelector('meta[name="application-name"]');
    var n = (m && m.content) || document.title.split(/\s+[—–|:-]\s+/)[0] || 'image';
    return n.replace(/[\\/:*?"<>|]+/g, '').trim() || 'image';
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function stamp(d) { d = d || new Date(); return pad(d.getFullYear() % 100) + pad(d.getMonth() + 1) + pad(d.getDate()) + pad(d.getHours()) + pad(d.getMinutes()); }
  var counts = {};   // per minute AND per extension, so a WebM and its MP4 share one name
  function fileName(ext) {
    ext = String(ext || 'png').replace(/^\./, '').toLowerCase();
    var s = stamp(), k = s + '.' + ext;
    if (!counts[k]) counts = (function (o) { for (var q in o) if (q.slice(0, s.length) === s) return o; return {}; })(counts);
    var count = counts[k] = (counts[k] || 0) + 1;
    return appName() + ' ' + s + (count > 1 ? ' ' + count : '') + '.' + ext;
  }
  function renameAnchor(a) {
    if (!a || !a.hasAttribute || !a.hasAttribute('download') || a.__snickerNamed) return;
    var n = a.getAttribute('download') || '', ext = IMG_EXT.exec(n);
    if (!ext && !n) { // download="" with a data:image/ or image blob href
      var h = a.getAttribute('href') || '', m = /^data:(?:image|video)\/(png|jpeg|webp|gif|bmp|avif|webm|mp4)/i.exec(h);
      if (m) ext = [0, m[1].replace('jpeg', 'jpg')];
    }
    if (!ext) return;
    a.setAttribute('download', fileName(ext[1]));
    a.__snickerNamed = true;
    setTimeout(function () { a.__snickerNamed = false; }, 0);   // reused anchors get a fresh name next time
  }
  var AP = HTMLAnchorElement.prototype, oClick = AP.click, oDispatch = AP.dispatchEvent;
  AP.click = function () { renameAnchor(this); return oClick.apply(this, arguments); };
  AP.dispatchEvent = function (ev) { if (ev && ev.type === 'click') renameAnchor(this); return oDispatch.apply(this, arguments); };
  document.addEventListener('click', function (e) { var a = e.target && e.target.closest && e.target.closest('a[download]'); if (a) renameAnchor(a); }, true);
  if (window.showSaveFilePicker) {
    var oPick = window.showSaveFilePicker;
    window.showSaveFilePicker = function (o) {
      if (o && o.suggestedName && IMG_EXT.test(o.suggestedName)) o = Object.assign({}, o, { suggestedName: fileName(IMG_EXT.exec(o.suggestedName)[1]) });
      return oPick.call(this, o);
    };
  }

  /* ---------------- boot ---------------- */
  var pending = 0;
  function soon() { if (pending) return; pending = requestAnimationFrame(function () { pending = 0; apply(); }); }
  function watch() {
    // pick up stylesheets that load or get injected later
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) {
        var n = ms[i].addedNodes[j];
        if (n.nodeName === 'STYLE' || n.nodeName === 'LINK') { if (n.id !== 'snicker-ui-style') { soon(); if (n.nodeName === 'LINK') n.addEventListener('load', soon); } }
      }
    }).observe(document.documentElement, { childList: true, subtree: true });
    var links = document.querySelectorAll('link[rel~="stylesheet"]');
    for (var i = 0; i < links.length; i++) links[i].addEventListener('load', soon);
  }
  function boot() { buildPicker(); apply(); }
  if (current !== 'default') { try { apply(); } catch (e) {} }   // early pass to limit the flash
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.addEventListener('load', soon);
  watch();
  window.addEventListener('storage', function (e) { if (e.key === KEY && byId[e.newValue]) { current = e.newValue; apply(); } });

  window.SnickerUI = { version: '1.0.1', themes: THEMES.map(function (t) { return { id: t.id, label: t.label }; }),
    setTheme: setTheme, getTheme: function () { return current; }, fileName: fileName, stamp: stamp, appName: appName, refresh: function () { apply(); } };
})();
