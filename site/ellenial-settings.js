/*! ellenial-settings.js · shared Ellenial pattern · AGPL-3.0 · no dependencies, no tracking
 *
 * The ☰ button and the Settings sheet of every Ellenial app (decided by Ellen, 8–15 Dec 2026).
 * Where the controls live, in every app:
 *   row 1  app icon · "Ellenial" · app name            (a thin line under it)
 *   row 2  ☰ settings · ‹ Back (inner screens) ……… app actions · "?" (where the app has help)
 * Settings opens as a sheet from the bottom: Language first, then Theme, the same order everywhere,
 * then the app's own settings, if it has any. Language and theme are NOT in the footer any more.
 *
 * HOW TO USE IN ANOTHER ELLENIAL APP
 * 1. Copy ellenial-settings.js and ellenial-settings.css into the app, unchanged. Load the stylesheet
 *    after the app's own (it reads --surface/--card, --ink, --muted, --accent, --on-accent, --peri,
 *    --line) and the script before the app's script (defer is fine). ellenial-theme.js must be loaded.
 * 2. Put the button first in row 2:  EllenialSettings.button({ label: 'Settings', onclick: openSettings })
 * 3. openSettings = function () { EllenialSettings.open({
 *      title: 'Settings', done: 'Done', close: 'Close', saved: 'Saved on this phone only.',
 *      lang: { label: 'Language', labels: { auto: 'Auto', sv: 'Svenska', en: 'English' },
 *              hint: 'Auto follows your phone.', get: fn -> 'auto'|'sv'|'en', set: fn(v) },   // or null
 *      theme: { label: 'Theme', labels: { auto: 'Auto', light: 'Light', dark: 'Dark' }, hint: 'Auto follows your phone.' },
 *      extra: { label: 'This room', items: [{ label, onclick }] }   // optional, the app's own things
 *    }) }
 *    Language options always show in their own language: "Svenska", "English".
 * 4. Test: opens, closes with Done, ✕, Esc or a tap outside; focus goes back to ☰; a pick shows at once.
 */
;(function () {
  'use strict'

  function el(tag, cls, text) {
    var e = document.createElement(tag)
    if (cls) e.className = cls
    if (text != null) e.textContent = text
    return e
  }
  function svg(paths, w) {
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg')
    s.setAttribute('width', w || 22); s.setAttribute('height', w || 22); s.setAttribute('viewBox', '0 0 24 24')
    s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2')
    s.setAttribute('stroke-linecap', 'round'); s.setAttribute('aria-hidden', 'true')
    var p = document.createElementNS(ns, 'path'); p.setAttribute('d', paths); s.appendChild(p)
    return s
  }

  function button(opts) {
    opts = opts || {}
    var b = el('button', 'es-menu')
    b.type = 'button'
    b.setAttribute('aria-label', opts.label || 'Settings')
    b.setAttribute('aria-haspopup', 'dialog')
    if (opts.id) b.id = opts.id
    b.appendChild(svg('M4 7h16M4 12h16M4 17h16'))
    if (opts.onclick) b.addEventListener('click', opts.onclick)
    return b
  }

  // A row of choices: one tap each, the chosen one filled + bold + underlined (never colour alone).
  function choices(label, keys, labels, current, onPick, langs) {
    var g = el('div', 'es-seg'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', label)
    var btns = keys.map(function (k) {
      var b = el('button', 'es-seg__btn', labels[k]); b.type = 'button'
      if (langs && langs[k]) b.lang = langs[k]
      b.setAttribute('aria-pressed', String(k === current))
      b.addEventListener('click', function () {
        btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)) })
        onPick(k)
      })
      g.appendChild(b); return b
    })
    return g
  }
  function block(label, control, hint) {
    var w = el('div', 'es-block')
    w.appendChild(el('p', 'es-label', label)); w.appendChild(control)
    if (hint) w.appendChild(el('p', 'es-hint', hint))
    return w
  }

  function open(cfg) {
    cfg = cfg || {}
    var opener = document.activeElement
    var d = el('dialog', 'es-sheet')
    var titleId = 'es-title-' + Math.random().toString(36).slice(2, 8)
    d.setAttribute('aria-labelledby', titleId)

    var head = el('div', 'es-head')
    var t = el('h2', 'es-title', cfg.title || 'Settings'); t.id = titleId
    var x = el('button', 'es-x'); x.type = 'button'; x.setAttribute('aria-label', cfg.close || 'Close')
    x.appendChild(svg('M6 6l12 12M18 6L6 18'))
    head.appendChild(t); head.appendChild(x); d.appendChild(head)

    if (cfg.lang) {
      var L = cfg.lang
      d.appendChild(block(L.label || 'Language',
        choices(L.label || 'Language', ['auto', 'sv', 'en'], L.labels || { auto: 'Auto', sv: 'Svenska', en: 'English' },
          L.get ? L.get() : 'auto', function (v) { if (L.set) L.set(v) }, { sv: 'sv', en: 'en' }),
        L.hint))
    }
    if (cfg.theme !== null && window.EllenialTheme) {
      var T = cfg.theme || {}
      d.appendChild(block(T.label || 'Theme',
        choices(T.label || 'Theme', ['auto', 'light', 'dark'], T.labels || { auto: 'Auto', light: 'Light', dark: 'Dark' },
          window.EllenialTheme.get(), function (v) { window.EllenialTheme.set(v) }),
        T.hint))
    }
    if (cfg.extra && cfg.extra.items && cfg.extra.items.length) {
      var ex = el('div', 'es-extra')
      if (cfg.extra.label) ex.appendChild(el('p', 'es-extra__label', cfg.extra.label))
      cfg.extra.items.forEach(function (it) {
        var b = el('button', 'es-row' + (it.danger ? ' es-row--danger' : ''), it.label); b.type = 'button'
        b.addEventListener('click', function () { close(); if (it.onclick) it.onclick() })
        ex.appendChild(b)
      })
      d.appendChild(ex)
    }
    if (cfg.saved) d.appendChild(el('p', 'es-saved', cfg.saved))
    var ok = el('button', 'es-ok', cfg.done || 'Done'); ok.type = 'button'
    d.appendChild(ok)

    var done = false
    function close() {
      if (done) return; done = true
      try { d.close() } catch (e) {}
      d.remove()
      if (opener && opener.focus) opener.focus()
      if (cfg.onclose) cfg.onclose()
    }
    ok.addEventListener('click', close)
    x.addEventListener('click', close)
    d.addEventListener('cancel', function (e) { e.preventDefault(); close() })
    // Close only when the press started on the backdrop (dragging text out of the sheet must not close it).
    var downOnBackdrop = false
    d.addEventListener('pointerdown', function (e) { downOnBackdrop = e.target === d })
    d.addEventListener('click', function (e) {
      if (e.target !== d || !downOnBackdrop) return
      var r = d.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
    })
    document.body.appendChild(d)
    d.showModal()
    return { close: close, el: d }
  }

  window.EllenialSettings = { button: button, open: open }
})()
