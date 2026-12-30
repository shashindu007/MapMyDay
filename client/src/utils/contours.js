// MapMyDay · client/src/utils/contours.js
// Contour lines (as on a map) for a seed text, as SVG paths. Pure functions.
// UI-05, UI-16 · docs/design/UI-05-today-as-a-course.md

import { seededRandom } from './course';

// How it works ("marching squares"):
//   1. Put a few hills on a grid, so every grid point has a height.
//   2. For one height, look at each small square of the grid. Where the ground crosses that height
//      between two corners, the contour line crosses that edge of the square.
//   3. Join the crossings from square to square into long lines.

const heightMap = (random, cols, rows) => {
  const hills = Array.from({ length: 7 }, () => ({
    x: random() * cols,
    y: random() * rows,
    height: 0.5 + random() * 0.7,
    wide: cols * (0.1 + random() * 0.16),
    long: cols * (0.1 + random() * 0.16),
  }));
  return (x, y) => hills.reduce((sum, h) => sum + h.height * Math.exp(-(((x - h.x) / h.wide) ** 2) - ((y - h.y) / h.long) ** 2), 0);
};

// One height -> [[[x, y], ...], ...]: a list of lines, each a list of points.
export const contourLines = (height, cols, rows, level) => {
  const points = new Map(); // edge name -> the point where the line crosses it
  const links = new Map(); // edge name -> the edges it is joined to

  const cross = (name, x1, y1, x2, y2) => {
    const a = height(x1, y1);
    const b = height(x2, y2);
    if (a > level === b > level) return null;
    const part = (level - a) / (b - a);
    points.set(name, [x1 + (x2 - x1) * part, y1 + (y2 - y1) * part]);
    return name;
  };
  const join = (a, b) => {
    links.set(a, [...(links.get(a) ?? []), b]);
    links.set(b, [...(links.get(b) ?? []), a]);
  };

  const isAbove = (x, y) => (height(x, y) > level ? 1 : 0);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      // All four corners on the same side: the line does not come here. That is most of the map.
      const above = isAbove(x, y) + isAbove(x + 1, y) + isAbove(x + 1, y + 1) + isAbove(x, y + 1);
      if (above === 0 || above === 4) continue;
      const crossed = [
        cross(`h${x},${y}`, x, y, x + 1, y),
        cross(`v${x + 1},${y}`, x + 1, y, x + 1, y + 1),
        cross(`h${x},${y + 1}`, x, y + 1, x + 1, y + 1),
        cross(`v${x},${y}`, x, y, x, y + 1),
      ].filter(Boolean);
      if (crossed.length >= 2) join(crossed[0], crossed[1]);
      if (crossed.length === 4) join(crossed[2], crossed[3]); // two lines pass through one square
    }
  }

  const lines = [];
  const used = new Set();
  const walk = (start) => {
    const line = [];
    let here = start;
    while (here && !used.has(here)) {
      used.add(here);
      line.push(points.get(here));
      here = links.get(here).find((next) => !used.has(next));
    }
    if (line.length > 2 && links.get(start).length === 2) line.push(line[0]); // a closed ring
    if (line.length > 2) lines.push(line);
  };
  // First the lines that begin at the edge of the map, then the closed rings.
  for (const [name, joined] of links) if (joined.length === 1) walk(name);
  for (const name of links.keys()) if (!used.has(name)) walk(name);
  return lines;
};

const SCALE = 20; // one grid step in the drawing
const round = (n) => Math.round(n * SCALE * 10) / 10;

// Points -> a soft path: the corners become the pull points of curves between the middles.
const softPath = (line) => {
  let path = `M${round(line[0][0])} ${round(line[0][1])}`;
  for (let i = 1; i < line.length - 1; i++) {
    const [x, y] = line[i];
    const [nx, ny] = line[i + 1];
    path += `Q${round(x)} ${round(y)} ${round((x + nx) / 2)} ${round((y + ny) / 2)}`;
  }
  const [x, y] = line.at(-1);
  return `${path}L${round(x)} ${round(y)}`;
};

// { width, height, paths: [{ d, thick }] }. Every fourth line is thick, as on a printed map.
export const contourMap = (seed, cols = 40, rows = 48, levels = 9) => {
  // Every height is calculated once and kept. Each line asks for the same points again, and a phone
  // needed more than a second for a full stamp book (UI-16).
  const calculate = heightMap(seededRandom(`${seed}-hills`), cols, rows);
  const grid = Array.from({ length: rows + 1 }, (_, y) => Array.from({ length: cols + 1 }, (__, x) => calculate(x, y)));
  const height = (x, y) => grid[y][x];
  const paths = Array.from({ length: levels }, (_, i) => ({
    d: contourLines(height, cols, rows, 0.12 + i * 0.13).map(softPath).join(''),
    thick: i % 4 === 0,
  })).filter((path) => path.d);
  return { width: cols * SCALE, height: rows * SCALE, paths };
};
