// MapMyDay · client/public/theme.js
// Sets light or dark BEFORE the first paint, so a dark-mode user never sees a white flash.
// UI-01 · docs/design/UI-01-colours-and-fonts.md
//
// A separate file on purpose: the Content-Security-Policy (public/_headers) blocks inline scripts.
// The key 'theme' is the one ThemeContext.jsx saves.
(function () {
  var theme = null;
  try {
    theme = localStorage.getItem('theme');
  } catch {
    // Blocked storage: follow the computer's own setting below.
  }
  if (theme !== 'light' && theme !== 'dark') {
    theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.dataset.theme = theme;
})();
