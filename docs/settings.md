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

## Only a part of the README

`read.hide` leaves out whole sections. To choose exactly what goes to the site, put comments around it, which GitHub does not show:

```markdown
# Awesome Things

> The title and the description can stay outside

<!--awesome-pages:start-->
## Tools
- [Name](https://example.com) - Description
<!--awesome-pages:end-->

## Sponsors
```

- There can be more than one pair. Without any, the whole file is read.
- To do the opposite, and leave something out, use `<!--awesome-pages:ignore:start-->` and `<!--awesome-pages:ignore:end-->`. They also work inside the first ones.
- Each comment goes in a line of its own, without spaces at its start or inside it.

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
| `profile` | A photo and big buttons, for the links of a person or a project. See [A page for your own links](#a-page-for-your-own-links) |

These settings mean the same in every theme, and each theme has its own defaults:

| Setting | Values |
| --- | --- |
| `color` | A hexadecimal color, between quotes |
| `font` | `system`, `serif`, `tahoma`, `inter`, `plus-jakarta-sans`, `jetbrains-mono`, `archivo`, `press-start-2p`, `playfair-display`, `bangers` |
| `mode` | `light`, `dark`, `auto` |
| `groupBy` | `section`, `marker`, `none` |
| `sortBy` | `original`, `name` |
| `decorations` | `true` decorates the site for Halloween, in October, and for Christmas, from December 1 to January 6. `false` by default |
| `head` | An HTML file with tags of your own for the `<head>` of the page. See [Your own tags in the head](#your-own-tags-in-the-head) |

Some themes have settings of their own: `icon` in `classic` (an emoji), `bands` in `poster` (a list of colors), and the ones of [`profile`](#a-page-for-your-own-links).

With `file` instead of `name`, the page is drawn by an HTML file that you write. See [Your own theme](own-theme.md).

## A page for your own links

The `profile` theme is for a page about you or about a project, to put in the bio of a social network. The README is your list of links: its title is your name, and its description is your bio.

```markdown
# Your Name

> What you do, in one line

## Follow

- [GitHub](https://github.com/you)
- [LinkedIn](https://www.linkedin.com/in/you)

## Projects

- [My project](https://example.com) - What it does
```

```yaml
theme:
  name: profile
  avatar: https://github.com/you.png
  buttons: shadow
```

| Setting | Values |
| --- | --- |
| `avatar` | The address of your photo, with `https://`. Without it, the page shows the first letter of the title |
| `buttons` | `rounded`, `square`, `outline`, `shadow` |
| `background` | `gradient`, `plain`, `pattern` |

- A section becomes a row of icons when it only has profiles in known networks, one in each, without descriptions. Any other section is made of buttons.
- It has no search, filters or export of bookmarks. For a long list, choose another theme.
- Links to an email address (`mailto:`) are not shown.

There is an example in [examples/profile](../examples/profile).

## Your own tags in the head

`head` names an HTML file beside `awwwesome.yml`. What is in it goes at the end of the `<head>` of the page, exactly as it is written:

```yaml
theme:
  name: newspaper
  head: head.html
```

```html
<meta name="google-site-verification" content="the code that the search engine gave you">
<link rel="me" href="https://example.social/@you">
<style>
  ::selection { background: gold; }
</style>
```

- It is for what a theme does not write: the tag that proves to a search engine that the site is yours, a counter of visits, a style.
- It comes after the styles of the theme, so a rule of yours wins over one of the theme with the same selector. The class names belong to each theme, and can change in a new version.
- It stays when you change the theme. The configurator keeps the setting, but its preview does not read the file.
- Add the file to the `paths` of the [workflow](publishing.md), so that changing it updates the site.
- A [theme of your own](own-theme.md) already has its head, and does not read this file.
