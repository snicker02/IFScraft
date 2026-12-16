/* IFScraft on snicker-kit, the shared snicker02 desktop controls (loaded from the site root). Every panel group
   (Editing, Material, Seed, Budget, View, Stack, Presets, Save & export, Shape) becomes a kit section: a floating
   palette on desktop, a tab on phones. MIT License, Copyright (c) 2026 Brad Stefanov (snicker02) */
const $ = (id) => document.getElementById(id);
// shared by the kit glue files: fit a rendered canvas to the size picked in the kit's Export panel and save it
function skFit(src, w, h, smooth) {
  if (src.width === w && src.height === h) return src;
  let cur = src, cw = src.width, ch = src.height;
  if (smooth !== false) {
    while (cw / 2 >= w && ch / 2 >= h) {
      const t = document.createElement('canvas'); t.width = Math.round(cw / 2); t.height = Math.round(ch / 2);
      const g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, t.width, t.height);
      cur = t; cw = t.width; ch = t.height;
    }
  }
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const g = out.getContext('2d'); g.imageSmoothingEnabled = smooth !== false; g.imageSmoothingQuality = 'high';
  g.drawImage(cur, 0, 0, w, h);
  return out;
}
function skSave(canvas, o, base) {
  return new Promise((res, rej) => canvas.toBlob((b) => {
    if (!b) { rej(new Error('encode failed')); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = base + '.' + o.ext;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); res();
  }, o.mime, o.quality));
}

function start() {
  if (!window.SnickerKit) return;   // no kit: the original layout stays
  const K = window.ifscraftKit;
  $('pngBtn').closest('.row').hidden = true;   // the kit's Export replaces save .png
  $('stage').append($('hud'), $('status'));
  document.querySelectorAll('#panel label.chk, #panelR label.chk').forEach((l) => { if (l.textContent.trim().length > 12) l.dataset.wide = ''; });
  const ICONS = { Editing: 'shape', Material: 'color', Seed: 'sparkle', Budget: 'detail', View: 'camera', Stack: 'layers', Presets: 'preset', 'Save & export': 'save', Shape: 'detail' };
  const groups = [...document.querySelectorAll('#panel > .group, #panelR > .group')];
  const sections = groups.map((g) => {
    const h = g.querySelector(':scope > h2'); const t = h ? h.textContent.trim() : 'Stack';
    return { id: 'ifc-' + t.toLowerCase().replace(/[^a-z0-9]+/g, '-'), title: t, icon: ICONS[t] || 'dot', el: g };
  });
  const order = ['Editing', 'Material', 'Seed', 'Stack', 'Presets', 'Budget', 'View', 'Save & export', 'Shape'];
  sections.sort((a, b) => order.indexOf(a.title) - order.indexOf(b.title));
  const kit = window.SnickerKit.create({
    app: 'IFScraft', version: '1.0.1',
    viewer: $('stage'),
    sections,
    presets: false,
    history: { undo: () => $('undoBtn').click(), redo: () => $('redoBtn').click(), state: () => ({ undo: !$('undoBtn').disabled, redo: !$('redoBtn').disabled }), keys: false },
    actions: {
      open: () => $('loadBtn').click(),
      reset: () => $('newBtn').click()
    },
    export: {
      formats: ['png', 'jpg', 'webp'], maxSize: K.maxDim(),
      source: () => K.size(),
      run: async (o) => {
        try { await skSave(skFit(K.exportCanvas(o.w, o.h), o.w, o.h), o, K.name()); kit.toast('Saved ' + o.w + ' × ' + o.h); }
        catch (e) { kit.toast('Export failed: ' + e.message); }
      }
    },
    keys: [['Click', 'Place a block'], ['Shift-click', 'Remove'], ['Drag', 'Orbit'], ['1–8', 'Material'], ['Tab', 'Seed / result'], ['F', 'Frame'], ['C', 'Orbit / flight'], ['?', 'Guide'], ['Ctrl+Z / Ctrl+Shift+Z', 'Undo / redo']],
    about: 'Recursive block builder: draw a seed, stack replicate / substitute / symmetrise operations, then export the build to Java (.schem, .nbt) or Bedrock (.mcpack, .mcstructure), .obj or .csv. Created with help from Claude AI.'
  });
  window.__kit = kit;
  $('helpBtn').textContent = 'Guide';
  ['frameBtn', 'camBtn', 'helpBtn'].forEach((id) => kit.addTop($(id)));
  ['topbar', 'panel', 'panelR', 'toggle', 'toggleR'].forEach((id) => { $(id).style.display = 'none'; });
  new ResizeObserver(() => K.resize()).observe($('stage'));
  K.resize();
  kit.syncHistory();
}
(function wait(n) { if (window.ifscraftKit || n > 400) start(); else setTimeout(() => wait(n + 1), 25); })(0);
