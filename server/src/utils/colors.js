// MapMyDay · server/src/utils/colors.js
// What a colour must look like, and the colour a new routine or category gets.
// UI-10 · docs/design/UI-10-routines-and-planner.md

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

// The first chart colour of the theme (docs/design/THEME.md). The same as in client/src/utils/routines.js.
// Only for new ones: what is saved keeps its colour.
const DEFAULT_COLOR = '#A3157F';

const COLOR_MESSAGE = `Colour must look like ${DEFAULT_COLOR}`;

module.exports = { HEX_COLOR, DEFAULT_COLOR, COLOR_MESSAGE };
