# The theme: The Course

**The idea in one line:** your day is an orienteering map. Tasks are checkpoints on a route, and finishing one punches your card.

Orienteering is a sport: you run with a map from checkpoint to checkpoint, and punch a card at each one. It fits the name MapMyDay, and it has its own colours, signs and shapes, so nothing is borrowed from the usual app templates.

**The one big thing:** the map on Today. Every date has its own terrain and its own route. Everything else stays quiet, so the map stands out.

## Colours

Each colour has **one job**. The values are in `client/src/styles/tokens.css`. Never write a colour value in another file.

| Job | Variable | Day | Night |
|---|---|---|---|
| Page | `--bg` | `#EAF2DF` | `#0D1916` |
| Panel | `--surface` | `#FFFFFF` | `#16261F` |
| Quiet area in a panel | `--surface-sunk` | `#F4F8EE` | `#112019` |
| Text | `--text` | `#17231C` | `#E8F1E4` |
| Quiet text | `--text-muted` | `#4A5A4F` | `#A5B8AA` |
| Route and main action (magenta) | `--primary` | `#A3157F` | `#FF8AD4` |
| Now, "you are here" (sun) | `--now` | `#FFC53D` | `#FFD466` |
| Done (forest) | `--success` | `#1F7040` | `#7ED69A` |
| Focus time (water) | `--water` | `#0A6C94` | `#6CC7EC` |
| Map lines, "please answer" | `--contour`, `--warning` | `#8A4B1F` | `#E0A272` |
| Delete and errors | `--danger` | `#B8261A` | `#FF8A7A` |
| Flag orange, drawings only | `--flag` | `#F2701D` | `#FF8A3D` |

- Every text colour has a contrast of at least 4.5:1 on its background. Flag orange does not, so it is never used for text.
- Yellow always has dark text on it, day and night (`--on-now`).
- Night is not the day colours turned around. It is the same map, read with a headlamp.

**Charts** use `--chart-1` to `--chart-6`, in this order:

| | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Day | `#A3157F` | `#C98500` | `#0B78A6` | `#D9541E` | `#6D5FC7` | `#2F8A50` |
| Night | `#E05BB4` | `#C98A12` | `#2E9CCB` | `#E0672F` | `#8D80E0` | `#3FA868` |

The order was checked for colour blindness: colours next to each other stay different. A new colour or another order needs a new check.

## Fonts

| Font | For | Why |
|---|---|---|
| National Park | Headings | Made after the carved signs of the US national parks |
| Atkinson Hyperlegible Next | Text and buttons | Made for people with low vision. 0 and O, 1 and l are easy to tell apart |
| Atkinson Hyperlegible Mono | Times | Numbers line up |

All three are free (SIL Open Font License). They are npm packages (Fontsource), so they load from our own site and no other company sees our users.

## Shapes

- Corners are nearly square, like a map sheet: 6 px on buttons, 8 px on panels.
- Panels have no shadow. Only things that float have one: menus, dialogs, messages.
- Buttons and inputs are 44 px high.

**Checkpoints use shape as well as colour,** so they work without colour:

| State | Shape |
|---|---|
| Later | Open circle with its number |
| Now | Flag in a yellow circle |
| Done | Filled circle with punched dots |
| Missed | Dashed circle with a line |
| Did you finish this? | Circle with a question mark |

## Buttons

| Kind | Use |
|---|---|
| `primary` | The one main action. At most one in each area |
| `secondary` | A normal action |
| `quiet` | A small or rare action, such as Delete or Reopen on a card |
| `danger` | Only inside the confirm dialog |

## Pictures

Icons, logo, map and stamps are our own SVG drawings, so there is nothing to pay or to credit. Icons are in `client/src/components/common/Icon.jsx`, on a 24 px grid with a 2 px line. If you need photos or other drawings later, write down the source and its licence here.

## Movement

Lively at key moments, calm while you work.

| Moment | What moves |
|---|---|
| An item is completed | Its box on the card is punched |
| The last item is completed | A stamp comes down on the card |
| Today opens | The route is drawn |
| A focus session runs | A runner goes slowly from the start to the checkpoint |
| A message or dialog opens | It slides in |
| Loading | A compass needle looks for north |

- Use CSS or the browser's own animation tools. No animation library.
- Nothing moves without a reason, and nothing moves in the background while the user reads.
- Everything stops when the user has "reduce motion" on. The rule is in `client/src/styles/base.css`.

## Words

- The map is in the pictures, not in the words. The button says **Complete**, not "Punch".
- One action has one name everywhere: **Plan day**, **Complete**, **Didn't do it**, **Reopen**.
- Never blame the user. Show progress, not loss. No "You lost your streak!".

## Do and don't

| Do | Don't |
|---|---|
| Use the variables | Write a colour value in a page |
| One main button in each area | Seven buttons with the same colour |
| Yellow only for "now" and "you are here" | Yellow because it looks nice |
| Contour lines on Today and on special scenes | Contour lines behind every panel |
| Shape or word **and** colour | Colour alone |
