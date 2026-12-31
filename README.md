<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="app/public/logo-dark.svg">
    <img src="app/public/logo-light.svg" alt="awwwesome!" width="420">
  </picture>
</p>

<p align="center">
  <a href="https://github.com/awesome-pages/awwwesome/actions/workflows/release.yml"><img src="https://github.com/awesome-pages/awwwesome/actions/workflows/release.yml/badge.svg" alt="Release"></a>
  <a href="https://github.com/awesome-pages/awwwesome/releases"><img src="https://img.shields.io/github/v/release/awesome-pages/awwwesome?color=db2777" alt="Latest version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-0891b2" alt="MIT license"></a>
  <a href="https://awwwesome.pages.dev"><img src="https://img.shields.io/badge/live-awwwesome.pages.dev-d97706" alt="Live at awwwesome.pages.dev"></a>
</p>

<p align="center"><strong>Turn an awesome list into a website. Pick a theme, and your README does the rest.</strong></p>

<p align="center">
  <a href="https://awwwesome.pages.dev">Create your site</a> ·
  <a href="https://awwwesome.pages.dev/#/showcase">See the showcase</a> ·
  <a href="https://youtu.be/pjGB3dbmlYA">Watch the video</a> ·
  <a href="https://awesome-pages.github.io/awesome-list-tools/">Visit a real one</a> ·
  <a href="docs/publishing.md">How to publish</a>
</p>

![Sixteen awesome lists, each one in a different theme](docs/images/themes.jpg)

You keep writing your list in Markdown, as always. awwwesome reads it and publishes a site with
search, filters and the look you chose. When the list changes, the site changes too.

- **24 themes for any list:** a newspaper, a periodic table, a comic book, a desktop of the nineties, an 8-bit game and more.
- **A page for your own links:** the `profile` theme turns a short README into a page with your photo, big buttons and the icons of your networks.
- **Yours in a few clicks:** color, font, light or dark, grouping and order, with a live preview.
- **No format to learn.** It understands sections, descriptions and markers such as 🔓 and 💰, and turns them into filters.
- **Dressed for the season:** optional decorations for Halloween and Christmas, over any theme, that come and go by themselves.
- **Published by GitHub.** A GitHub Action updates the site after every change, in GitHub Pages. No server and no account.
- **Bookmarks in and out.** Start a list from the bookmarks of your browser, and let visitors export the links to theirs.
- **Ready for search engines:** every link is in the page, with title, description, structured data and sitemap.
- **Works without JavaScript,** on phones and with the keyboard.
- **No ads, no trackers, no third-party scripts.**

| Choose a theme and see your own list in it | Publish it in three steps |
| --- | --- |
| ![The configurator, with the themes on the left and the site on the right](docs/images/configurator.jpg) | ![The three steps to publish, each with a button that opens GitHub](docs/images/publish.jpg) |

| Newspaper | Elements | Arcade |
| --- | --- | --- |
| ![Awesome Security as the front page of a newspaper](app/public/showcase/newspaper.jpg) | ![Awesome Astronomy as a periodic table](app/public/showcase/elements.jpg) | ![Awesome Pixel Art as an 8-bit game](app/public/showcase/arcade.jpg) |

[![Watch the 58-second demo on YouTube](docs/images/video-thumb.jpg)](https://youtu.be/pjGB3dbmlYA)

## Table of Contents

- [Quick start](#quick-start)
- [How it works](#how-it-works)
- [Install](#install)
- [Documentation](#documentation)
- [Maintainers](#maintainers)
- [Thanks](#thanks)
- [Contributing](#contributing)
- [License](#license)

## Quick start

1. Open [awwwesome.pages.dev](https://awwwesome.pages.dev) and paste the address of your list.
2. Pick a theme and adjust it.
3. Click **Add to my repository** and follow the three steps. GitHub opens with each file already filled in.

About a minute later your site is live. Everything you chose is in one small file, `awwwesome.yml`,
beside your README:

```yaml
title: Awesome List Tools
theme:
  name: newspaper
  color: "#0f766e"
```

## How it works

```mermaid
flowchart LR
  readme["README.md: your list"]
  yaml["awwwesome.yml: your choices"]
  subgraph action["GitHub Action"]
    parser["Parser: Markdown to JSON"]
    theme["Theme: JSON to HTML"]
  end
  pages["GitHub Pages: your site"]
  app["Configurator: awwwesome.pages.dev"]

  app -->|"writes"| yaml
  readme --> parser
  yaml --> parser
  parser --> theme
  yaml --> theme
  theme --> pages
```

- **The list and the look are independent.** Any theme shows any list, and changing the theme never touches your README.
- **The preview is the real thing.** The configurator and the Action run the same code.
- **Your list stays yours.** The configurator reads public files from your browser. Bookmarks are never uploaded.

## Install

There is nothing to install to publish a list. To work on the code you need Node 22 and pnpm 10, and
for now the [parser](https://github.com/awesome-pages/parser) in the folder beside this one:

```sh
git clone https://github.com/awesome-pages/parser.git
git clone https://github.com/awesome-pages/awwwesome.git
(cd parser && pnpm install && pnpm build)
cd awwwesome
pnpm install
```

| Command | What it does |
| --- | --- |
| `pnpm app` | Configurator at `127.0.0.1:5301` |
| `pnpm preview` | One list in every theme, at `127.0.0.1:5300` |
| `pnpm test` | Tests (Vitest) |
| `pnpm lint` · `pnpm typecheck` | Biome and types |
| `pnpm build` | Command line and GitHub Action |

## Documentation

| Document | What's in it |
| --- | --- |
| [Publish your list](docs/publishing.md) | The steps, the workflow and the inputs of the Action |
| [Settings](docs/settings.md) | Everything that goes in `awwwesome.yml`, and the 24 themes |
| [Your own theme](docs/own-theme.md) | A page that you write in HTML, and the data it reads |
| [Command line](docs/command-line.md) | Building the site without the Action, and search engines |
| [Development](docs/development.md) | How the code is organized, and how to make a theme |
| [Changelog](CHANGELOG.md) | What changed in each version |

## Maintainers

[José Teles](https://github.com/teles)

## Thanks

- The authors of the lists in the showcase. They are previews made from public READMEs, and their authors have no connection with awwwesome.
- Sanzo Wada, for the color combinations of the `wada` theme and the colors of the `swatch` theme, digitized by [Dain M. Blodorn Kim](https://github.com/dblodorn/sanzo-wada) and [Matt DesLauriers](https://github.com/mattdesl/dictionary-of-colour-combinations).
- [Tuxemon](https://www.tuxemon.org) and its artists, for the creatures of the `dex` theme. Each site names who drew the ones it shows.
- Fonts: Inter, Plus Jakarta Sans, JetBrains Mono, Archivo, Press Start 2P, Playfair Display and Bangers, under the SIL Open Font License, packaged by [Fontsource](https://fontsource.org).

## Contributing

Issues and pull requests are welcome, and a new theme is a great first one. Before opening a pull
request, run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`, and commit the `action`
folder that the build writes. Commit messages follow Conventional Commits: versions and the
[changelog](CHANGELOG.md) come from them.

## License

[MIT](LICENSE) © Awesome Pages. The fonts keep their own license.
