# Settings

Everything is optional. They go in `awwwesome.yml`, beside the README:

```yaml
title: Awesome List Tools
read:
  hide: [Contents, Contributing]
  markers:
    "💻": Command line
    "🤖": GitHub Action
theme:
  name: classic
  color: "#3B82F6"
```

See it in use in [Awesome List Tools](https://github.com/awesome-pages/awesome-list-tools) and in [its website](https://awesome-pages.github.io/awesome-list-tools/).

`read` says how to understand the list, and `theme` how to show it. They are independent: any theme shows any list.

## Themes

| Name | Look |
| --- | --- |
| `classic` | A grid of cards under a header with search and filters |
| `guide` | A side menu of sections and one line for each link |
| `terminal` | A keyboard-driven list with a panel for the details |
| `poster` | A huge title and a band of solid color for each section |
| `table` | A table with sortable columns, for long lists |
| `board` | A board with one column of cards for each section |
| `columns` | Three panes: sections, links and details |
| `bento` | Pastel tiles of different sizes, one for each section |
| `wada` | Vertical strips in a color combination by Sanzo Wada |
| `minimal` | Only text and blue links, like the first pages of the web |
| `swiss` | A strict grid with heavy type and numbered sections |
| `desktop` | A computer of the nineties: folders, windows and a taskbar |
| `arcade` | An 8-bit game where each section is a level |
| `newspaper` | A front page with headlines, columns and short news |
| `elements` | A periodic table where each link is an element |
| `comic` | A comic book page with panels and speech bubbles |

These settings mean the same in every theme, and each theme has its own defaults:

| Setting | Values |
| --- | --- |
| `color` | A hexadecimal color, between quotes |
| `font` | `system`, `serif`, `tahoma`, `inter`, `plus-jakarta-sans`, `jetbrains-mono`, `archivo`, `press-start-2p`, `playfair-display`, `bangers` |
| `mode` | `light`, `dark`, `auto` |
| `groupBy` | `section`, `marker`, `none` |
| `sortBy` | `original`, `name` |
| `decorations` | `true` decorates the site for Halloween, in October, and for Christmas, from December 1 to January 6. `false` by default |

Some themes have settings of their own: `icon` in `classic` (an emoji) and `bands` in `poster` (a list of colors).

With `file` instead of `name`, the page is drawn by an HTML file that you write. See [Your own theme](own-theme.md).
