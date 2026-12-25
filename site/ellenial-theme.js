/*! ellenial-theme.js · shared Ellenial pattern · AGPL-3.0 · no dependencies, no tracking
 *
 * Auto / Light / Dark for any Ellenial app. The choice is saved on this device only
 * (localStorage), never sent anywhere, no account.
 *
 * THE ORIGINAL of this file lives in the ellenial repo (site/). Change it there, then copy it
 * unchanged into every app. ops/check-shared-copies.mjs in that repo tells when a copy differs.
 *
 * HOW TO USE IN ANOTHER ELLENIAL APP
 * 1. Copy this file into the app's public folder, unchanged.
 * 2. Load it in <head>, BEFORE the stylesheet, as a normal (not async/defer) script, so the
 *    page is painted in the right colours from the first frame:
 *      <script src="/ellenial-theme.js" data-light="#FEF2E2" data-dark="#17141F"></script>
 *    data-light / data-dark = the browser bar colour (meta theme-color) for each theme.
 *    Optional data-key="…" if one origin hosts several apps that want separate choices.
 * 3. In CSS, light colours on :root, dark colours on :root[data-theme="dark"]. Keep the same
 *    dark block under @media (prefers-color-scheme: dark) { :root:not([data-theme]) { … } }
 *    so the page still follows the phone when JavaScript is off.
 * 4. Put the switch somewhere: EllenialTheme.control({ labels: { auto, light, dark } })
 *    returns a ready <span role="group"> with three buttons (one tap each). Style the classes
 *    .theme-switch and .theme-switch__btn[aria-pressed="true"] in the app.
 * 5. Anything drawn outside CSS (maps, canvas, charts) listens for changes:
 *    EllenialTheme.onChange(({ resolved }) => redraw(resolved === 'dark'))
 *
 * TESTING: add ?theme=light or ?theme=dark (or ?theme=auto) to the address. It applies to
 * that visit only and is NOT saved, so a shared test link never changes anyone's own choice.
 * Tapping the switch still saves as normal.
 *
 * API: EllenialTheme.get()      -> 'auto' | 'light' | 'dark'  (what is chosen)
 *      EllenialTheme.resolved() -> 'light' | 'dark'           (what is shown)
 *      EllenialTheme.set(pref)  -> saves and applies
 *      EllenialTheme.onChange(fn) -> returns an unsubscribe function
 *      EllenialTheme.control(opts) -> the switch element
 * The <html> element gets data-theme="light|dark" (shown) and data-theme-pref="auto|light|dark".
 */
(function () {
  'use strict';

  const CHOICES = ['auto', 'light', 'dark'];
  const DEFAULT_STORAGE_KEY = 'ellenial:theme';
  const DEFAULT_LABELS = { auto: 'Auto', light: 'Light', dark: 'Dark' };
  const DEFAULT_SWITCH_CLASS = 'theme-switch';

  // What the app wrote on this file's own <script> tag: data-light, data-dark, data-key.
  const scriptTag = document.currentScript;
  const settings = (scriptTag && scriptTag.dataset) || {};
  const storageKey = settings.key || DEFAULT_STORAGE_KEY;

  const page = document.documentElement;
  const phonePrefersDark = window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

  let changeListeners = [];
  let switchesOnPage = [];

  /* ---------- reading and saving the choice ---------- */

  // Storage can be switched off (private mode, strict settings). Then the page simply follows
  // the phone, and nothing breaks.
  function readSavedChoice() {
    try {
      const saved = localStorage.getItem(storageKey);
      // "auto" is never stored: no saved value means Auto.
      return saved === 'light' || saved === 'dark' ? saved : 'auto';
    } catch (error) {
      return 'auto';
    }
  }

  function saveChoice(choice) {
    try {
      if (choice === 'auto') localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, choice);
    } catch (error) {
      // Private mode: the choice lasts for this visit only, which is fine.
    }
  }

  // ?theme=dark in the address applies to this visit only and is never saved (for testing).
  function choiceFromAddress() {
    try {
      const asked = new URLSearchParams(location.search).get('theme');
      return CHOICES.indexOf(asked) >= 0 ? asked : null;
    } catch (error) {
      return null;
    }
  }

  let chosen = choiceFromAddress() || readSavedChoice();

  /* ---------- showing the choice ---------- */

  function themeShownFor(choice) {
    if (choice !== 'auto') return choice;
    return phonePrefersDark && phonePrefersDark.matches ? 'dark' : 'light';
  }

  function apply() {
    const shown = themeShownFor(chosen);
    page.setAttribute('data-theme', shown);
    page.setAttribute('data-theme-pref', chosen);
    page.style.colorScheme = shown;

    // The browser's own bar around the page gets the theme's colour too.
    const barColour = shown === 'dark' ? settings.dark : settings.light;
    if (barColour) {
      document.querySelectorAll('meta[name="theme-color"]').forEach(function (meta) {
        meta.setAttribute('content', barColour);
      });
    }

    switchesOnPage.forEach(markChosenButton);

    const news = { pref: chosen, resolved: shown };
    changeListeners.forEach(function (listener) {
      // One app's broken listener must not stop the theme from changing.
      try {
        listener(news);
      } catch (error) {
        console.warn('theme listener:', error);
      }
    });
  }

  function set(choice) {
    if (CHOICES.indexOf(choice) < 0) return;
    chosen = choice;
    saveChoice(choice);
    apply();
  }

  // The phone switching between light and dark only matters while on Auto.
  function onPhoneThemeChange() {
    if (chosen === 'auto') apply();
  }
  if (phonePrefersDark) {
    // Older Safari only knows addListener.
    if (phonePrefersDark.addEventListener) {
      phonePrefersDark.addEventListener('change', onPhoneThemeChange);
    } else {
      phonePrefersDark.addListener(onPhoneThemeChange);
    }
  }

  // Another tab of the same app changed the choice: follow it.
  window.addEventListener('storage', function (event) {
    if (event.key === storageKey && !choiceFromAddress()) {
      chosen = readSavedChoice();
      apply();
    }
  });

  /* ---------- the ready-made switch ---------- */

  function markChosenButton(switchElement) {
    switchElement.querySelectorAll('[data-theme-value]').forEach(function (choiceButton) {
      const isChosen = choiceButton.getAttribute('data-theme-value') === chosen;
      choiceButton.setAttribute('aria-pressed', String(isChosen));
    });
  }

  function control(options) {
    options = options || {};
    const labels = options.labels || DEFAULT_LABELS;
    const className = options.className || DEFAULT_SWITCH_CLASS;

    const switchElement = document.createElement('span');
    switchElement.className = className;
    switchElement.setAttribute('role', 'group');
    switchElement.setAttribute('aria-label', options.label || 'Theme');

    CHOICES.forEach(function (choice, position) {
      const isFirst = position === 0;
      if (!isFirst && options.separator != null) switchElement.append(options.separator);

      const choiceButton = document.createElement('button');
      choiceButton.type = 'button';
      choiceButton.className = className + '__btn';
      choiceButton.setAttribute('data-theme-value', choice);
      choiceButton.textContent = labels[choice];
      if (choice === 'auto' && options.autoHint) choiceButton.title = options.autoHint;
      choiceButton.addEventListener('click', function () {
        set(choice);
      });
      switchElement.append(choiceButton);
    });

    // Apps re-render often; forget switches that are no longer on the page.
    switchesOnPage = switchesOnPage.filter(function (earlierSwitch) {
      return earlierSwitch.isConnected;
    });
    switchesOnPage.push(switchElement);
    markChosenButton(switchElement);
    return switchElement;
  }

  function onChange(listener) {
    changeListeners.push(listener);
    return function unsubscribe() {
      changeListeners = changeListeners.filter(function (other) {
        return other !== listener;
      });
    };
  }

  window.EllenialTheme = {
    get: function () {
      return chosen;
    },
    resolved: function () {
      return themeShownFor(chosen);
    },
    set: set,
    onChange: onChange,
    control: control,
  };

  apply();
})();
