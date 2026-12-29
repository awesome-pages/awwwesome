# <picture><source media="(prefers-color-scheme: dark)" srcset="app/public/logo-dark.svg"><img src="app/public/logo-light.svg" alt="awwwesome" height="40"></picture>

Turns the README of an awesome list into a website.

Try it with your list at [awwwesome.pages.dev](https://awwwesome.pages.dev).

## Publish your list

1. Add `awwwesome.yml` beside the README. The [configurator](https://awwwesome.pages.dev) writes it for you, and without it the site uses the `classic` theme.
2. Add `.github/workflows/site.yml`:

   ```yaml
   name: Site
   on:
     push:
       branches: [main]
       paths: [README.md, awwwesome.yml, .github/workflows/site.yml]
     pull_request:
       paths: [README.md, awwwesome.yml, .github/workflows/site.yml]
     workflow_dispatch:

   permissions:
     contents: read
     pages: write
     id-token: write

   concurrency:
     group: site-${{ github.ref }}

   jobs:
     site:
       runs-on: ubuntu-latest
       environment: ${{ github.event_name != 'pull_request' && 'github-pages' || '' }}
       steps:
         - uses: actions/checkout@v7
         - uses: awesome-pages/awwwesome@v0
   ```

3. In the settings of the repository, open **Pages** and choose **GitHub Actions** as the source.

From then on, every change to the list updates the site. In pull requests the site is only built, which shows problems before they are merged.

The list can be any Markdown file. Say which one in `awwwesome.yml`, and add it to the `paths` of the workflow:

```yaml
source: docs/README.md # or the full address of a file, such as https://example.com/list.md
```

A list that is in another place does not start the workflow when it changes. Add a `schedule` to update the site from time to time.

| Input | Meaning |
| --- | --- |
| `folder` | Folder with the README and `awwwesome.yml`. The root by default |
| `url` | Address of the site, if it is not the one of GitHub Pages |
| `deploy` | `false` only builds the site, in the folder of the output `folder`, to publish it elsewhere |

## Command line

> The package is not on npm yet.

```sh
awwwesome build path/to/the/list --out dist
```

It writes an `index.html` and its fonts, ready for GitHub Pages or any other host. Every link is in the page itself, so it can be read without JavaScript.

Visitors can search, filter and export the links, all or only the filtered ones, to a file that Chrome and other browsers import as bookmarks.

## Settings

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

### Themes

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

Some themes have settings of their own: `icon` in `classic` (an emoji) and `bands` in `poster` (a list of colors).

## Search engines

Every theme writes the same title, description, structured data and tags for social networks, one main heading, sections as headings and every link in the page itself.

The canonical address, `sitemap.xml` and `robots.txt` need to know where the site will be:

```sh
awwwesome build path/to/the/list --out dist --url https://owner.github.io/list/
```

## Configurator

The page in `app` writes `awwwesome.yml` for you. It starts from a public repository or from the bookmarks file that browsers export, which it turns into a `README.md` without sending it anywhere. The preview is made from the same file, and **Add to my repository** opens GitHub with it filled in.

```sh
pnpm app         # http://127.0.0.1:5301
pnpm app:build   # static files in dist-app
```

## Development

The list is read by [@awesome-pages/parser](https://github.com/awesome-pages/parser), which for now is linked from `../parser` and has to be built there first.

```sh
pnpm install
pnpm test
pnpm build     # also writes the files of the action, which are committed
pnpm preview   # the example in every theme, at http://127.0.0.1:5300
```

A theme is a file in `src/themes` with its defaults, its own settings, its CSS and a function that draws the page. Search, filters and shortcuts come from `src/client` through `data-*` attributes.
