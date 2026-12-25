/*! ellenial-settings.js · shared Ellenial pattern · AGPL-3.0 · no dependencies, no tracking
 *
 * The ☰ button and the Settings sheet of every Ellenial app (decided by Ellen, 8–15 Dec 2026).
 * Where the controls live, in every app:
 *   row 1  app icon · "Ellenial" · app name            (a thin line under it)
 *   row 2  ☰ settings · ‹ Back (inner screens) ……… app actions · "?" (where the app has help)
 * Settings opens as a sheet from the bottom: Language first, then Theme, the same order everywhere,
 * then the app's own settings, if it has any. Language and theme are NOT in the footer any more.
 *
 * THE ORIGINAL of this file lives in the ellenial repo (site/). Change it there, then copy it
 * unchanged into every app. ops/check-shared-copies.mjs in that repo tells when a copy differs.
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
 *      extra: { label: 'This room', items: [{ label, onclick }] },  // optional, the app's own things
 *      about: ['A short note about how the app works.']               // optional, plain lines before 'saved'
 *    }) }
 *    Language options always show in their own language: "Svenska", "English".
 * 4. Test: opens, closes with Done, ✕, Esc or a tap outside; focus goes back to ☰; a pick shows at once.
 */
(function () {
  'use strict';

  const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
  const ICON_SIZE = 22;
  const MENU_ICON_PATH = 'M4 7h16M4 12h16M4 17h16';
  const CLOSE_ICON_PATH = 'M6 6l12 12M18 6L6 18';

  const LANGUAGE_CHOICES = ['auto', 'sv', 'en'];
  const DEFAULT_LANGUAGE_LABELS = { auto: 'Auto', sv: 'Svenska', en: 'English' };
  // Each language's own name is marked as that language, so a screen reader says it right.
  const LANGUAGE_OF_CHOICE = { sv: 'sv', en: 'en' };

  const THEME_CHOICES = ['auto', 'light', 'dark'];
  const DEFAULT_THEME_LABELS = { auto: 'Auto', light: 'Light', dark: 'Dark' };

  /* ---------- small building blocks ---------- */

  function makeElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    if (text != null) element.textContent = text;
    return element;
  }

  function makeButton(className, text) {
    const button = makeElement('button', className, text);
    button.type = 'button';
    return button;
  }

  function makeLineIcon(pathData) {
    const icon = document.createElementNS(SVG_NAMESPACE, 'svg');
    icon.setAttribute('width', ICON_SIZE);
    icon.setAttribute('height', ICON_SIZE);
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('fill', 'none');
    icon.setAttribute('stroke', 'currentColor');
    icon.setAttribute('stroke-width', '2');
    icon.setAttribute('stroke-linecap', 'round');
    icon.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(SVG_NAMESPACE, 'path');
    path.setAttribute('d', pathData);
    icon.appendChild(path);
    return icon;
  }

  /* ---------- the ☰ button ---------- */

  function button(options) {
    options = options || {};
    const menuButton = makeButton('es-menu');
    menuButton.setAttribute('aria-label', options.label || 'Settings');
    menuButton.setAttribute('aria-haspopup', 'dialog');
    if (options.id) menuButton.id = options.id;
    menuButton.appendChild(makeLineIcon(MENU_ICON_PATH));
    if (options.onclick) menuButton.addEventListener('click', options.onclick);
    return menuButton;
  }

  /* ---------- the parts of the sheet ---------- */

  // A row of choices: one tap each, the chosen one filled + bold + underlined (never colour alone).
  function makeChoiceRow(groupLabel, choiceKeys, labels, currentKey, onPick, languageOfChoice) {
    const group = makeElement('div', 'es-seg');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', groupLabel);

    const choiceButtons = choiceKeys.map(function (choiceKey) {
      const choiceButton = makeButton('es-seg__btn', labels[choiceKey]);
      if (languageOfChoice && languageOfChoice[choiceKey]) {
        choiceButton.lang = languageOfChoice[choiceKey];
      }
      choiceButton.setAttribute('aria-pressed', String(choiceKey === currentKey));
      choiceButton.addEventListener('click', function () {
        choiceButtons.forEach(function (other) {
          other.setAttribute('aria-pressed', String(other === choiceButton));
        });
        onPick(choiceKey);
      });
      group.appendChild(choiceButton);
      return choiceButton;
    });
    return group;
  }

  function makeBlock(label, control, hint) {
    const block = makeElement('div', 'es-block');
    block.appendChild(makeElement('p', 'es-label', label));
    block.appendChild(control);
    if (hint) block.appendChild(makeElement('p', 'es-hint', hint));
    return block;
  }

  function makeLanguageBlock(language) {
    const label = language.label || 'Language';
    const chosen = language.get ? language.get() : 'auto';
    const choiceRow = makeChoiceRow(
      label,
      LANGUAGE_CHOICES,
      language.labels || DEFAULT_LANGUAGE_LABELS,
      chosen,
      function (choice) {
        if (language.set) language.set(choice);
      },
      LANGUAGE_OF_CHOICE,
    );
    return makeBlock(label, choiceRow, language.hint);
  }

  function makeThemeBlock(theme) {
    const label = theme.label || 'Theme';
    const choiceRow = makeChoiceRow(
      label,
      THEME_CHOICES,
      theme.labels || DEFAULT_THEME_LABELS,
      window.EllenialTheme.get(),
      function (choice) {
        window.EllenialTheme.set(choice);
      },
    );
    return makeBlock(label, choiceRow, theme.hint);
  }

  // The app's own rows. A tap closes the sheet first, then does the row's own thing.
  function makeExtraRows(extra, closeSheet) {
    const section = makeElement('div', 'es-extra');
    if (extra.label) section.appendChild(makeElement('p', 'es-extra__label', extra.label));
    extra.items.forEach(function (item) {
      const row = makeButton('es-row' + (item.danger ? ' es-row--danger' : ''), item.label);
      row.addEventListener('click', function () {
        closeSheet();
        if (item.onclick) item.onclick();
      });
      section.appendChild(row);
    });
    return section;
  }

  function makeAboutLines(lines) {
    const section = makeElement('div', 'es-about');
    lines.forEach(function (line) {
      section.appendChild(makeElement('p', 'es-hint', line));
    });
    return section;
  }

  /* ---------- the Settings sheet ---------- */

  function open(config) {
    config = config || {};
    // Remember what had the focus (the ☰ button), so it can get the focus back on close.
    const opener = document.activeElement;

    const sheet = makeElement('dialog', 'es-sheet');
    const titleId = 'es-title-' + Math.random().toString(36).slice(2, 8);
    sheet.setAttribute('aria-labelledby', titleId);

    const head = makeElement('div', 'es-head');
    const title = makeElement('h2', 'es-title', config.title || 'Settings');
    title.id = titleId;
    const closeButton = makeButton('es-x');
    closeButton.setAttribute('aria-label', config.close || 'Close');
    closeButton.appendChild(makeLineIcon(CLOSE_ICON_PATH));
    head.appendChild(title);
    head.appendChild(closeButton);
    sheet.appendChild(head);

    if (config.lang) sheet.appendChild(makeLanguageBlock(config.lang));

    // theme: null hides the theme row; leaving it out shows it with English labels.
    if (config.theme !== null && window.EllenialTheme) {
      sheet.appendChild(makeThemeBlock(config.theme || {}));
    }
    if (config.extra && config.extra.items && config.extra.items.length) {
      sheet.appendChild(makeExtraRows(config.extra, close));
    }
    if (config.about && config.about.length) sheet.appendChild(makeAboutLines(config.about));
    if (config.saved) sheet.appendChild(makeElement('p', 'es-saved', config.saved));

    const doneButton = makeButton('es-ok', config.done || 'Done');
    sheet.appendChild(doneButton);

    let isClosed = false;
    function close() {
      if (isClosed) return;
      isClosed = true;
      try {
        sheet.close();
      } catch (error) {
        // The sheet was already closed by the browser: fine.
      }
      sheet.remove();
      if (opener && opener.focus) opener.focus();
      if (config.onclose) config.onclose();
    }

    doneButton.addEventListener('click', close);
    closeButton.addEventListener('click', close);
    // Esc: close our own way, so the focus goes back and onclose runs.
    sheet.addEventListener('cancel', function (event) {
      event.preventDefault();
      close();
    });

    // A tap on the dimmed area outside closes the sheet, but only when the press also started
    // there (dragging to select text and letting go outside must not close it).
    let pressStartedOutside = false;
    sheet.addEventListener('pointerdown', function (event) {
      pressStartedOutside = event.target === sheet;
    });
    sheet.addEventListener('click', function (event) {
      if (event.target !== sheet || !pressStartedOutside) return;
      const box = sheet.getBoundingClientRect();
      const isOutside =
        event.clientX < box.left ||
        event.clientX > box.right ||
        event.clientY < box.top ||
        event.clientY > box.bottom;
      if (isOutside) close();
    });

    document.body.appendChild(sheet);
    sheet.showModal();
    return { close: close, el: sheet };
  }

  window.EllenialSettings = { button: button, open: open };
})();
