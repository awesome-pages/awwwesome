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

<!-- awesome-pages:start -->
## Tools
- [Name](https://example.com) - Description
<!-- awesome-pages:end -->

## Sponsors
```

- There can be more than one pair. Without any, the whole file is read.
- To do the opposite, and leave something out, use `<!-- awesome-pages:ignore:start -->` and `<!-- awesome-pages:ignore:end -->`. They also work inside the first ones.
- Each comment goes in a line of its own, without spaces before it.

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
| `blueprint` | A technical drawing, with a numbered sheet for each section |
| `stamps` | A stamp album, with a perforated stamp for each link |
| `toolbox` | A friendly catalog of tools, with an icon for each section. See [A catalog of tools](#a-catalog-of-tools) |
| `swatch` | Paint samples, with a scale of tones for each section. See [Paint samples](#paint-samples) |
| `dex` | A game of creatures to discover, one for each link. See [Creatures to discover](#creatures-to-discover) |
| `trail` | A path to follow in order, for lists of things to learn. See [A path to learn](#a-path-to-learn) |
| `roadmap` | A whole subject as a diagram, for lists with subsections. See [A subject at a glance](#a-subject-at-a-glance) |
| `chat` | Conversations with messages, which show what is new. See [What is new, as messages](#what-is-new-as-messages) |
| `search` | A search page with ranked results, for very long lists. See [A search page](#a-search-page) |
| `moodboard` | A wall with the picture of each website, for lists to choose by the look. See [A wall of pictures](#a-wall-of-pictures) |
| `profile` | A photo and big buttons, for the links of a person or a project. See [A page for your own links](#a-page-for-your-own-links) |

These settings mean the same in every theme, and each theme has its own defaults:

| Setting | Values |
| --- | --- |
| `color` | A hexadecimal color, between quotes |
| `font` | `system`, `serif`, `tahoma`, `inter`, `plus-jakarta-sans`, `nunito`, `jetbrains-mono`, `archivo`, `press-start-2p`, `playfair-display`, `bangers` |
| `mode` | `light`, `dark`, `auto` |
| `groupBy` | `section`, `marker`, `none` |
| `sortBy` | `original`, `name` |
| `decorations` | `true` decorates the site for Halloween, in October, and for Christmas, from December 1 to January 6. `false` by default |
| `head` | An HTML file with tags of your own for the `<head>` of the page. See [Your own tags in the head](#your-own-tags-in-the-head) |

Some themes have settings of their own: `icon` in `classic` (an emoji), `bands` in `poster` (a list of colors), and the ones of [`toolbox`](#a-catalog-of-tools), [`swatch`](#paint-samples), [`chat`](#what-is-new-as-messages), [`search`](#a-search-page), [`moodboard`](#a-wall-of-pictures) and [`profile`](#a-page-for-your-own-links).

With `file` instead of `name`, the page is drawn by an HTML file that you write. See [Your own theme](own-theme.md).

## A catalog of tools

The `toolbox` theme is for lists of things to use, more than to read. Everything is in a single grid of cards, with a big search, a button for each section and an icon that tells the sections apart. Visitors can mark favorites, which stay only in their browser.

```yaml
theme:
  name: toolbox
  note: No signup · No download · No paywall
  icons:
    Regex: regex
    Image manipulation: images
    Other: none
```

| Setting | Values |
| --- | --- |
| `tile` | What each card shows: `section-icon`, `initials` (two letters of its name) or `favicon` (the icon of its website) |
| `note` | The line under the search. Without it, the description of the list |
| `icons` | An icon for each section, by its title. The names are the ones of [Lucide](https://lucide.dev/icons), and `none` leaves the section without one |

- A section that is not in `icons` receives an icon that goes with its title, when there is one. The cards of a section without an icon show initials.
- A subsection without an icon of its own uses the one of the section around it.
- With `favicon`, the icons are downloaded when the site is generated, so visitors make no requests to other websites. A link to GitHub has the picture of who owns the repository. A website without an icon in PNG, ICO, JPEG, GIF or WebP shows initials, and so does the preview of the configurator.

## Paint samples

The `swatch` theme turns each link into a paint sample. Each section has a hue, and its links go from the lightest tone to the darkest. It looks better with up to 12 sections and about 100 links, as the color takes most of each card.

```yaml
theme:
  name: swatch
  palette: wada
```

| Setting | Values |
| --- | --- |
| `palette` | `oklch` calculates the colors. `wada` uses the ones of _A Dictionary of Color Combinations_, by Sanzo Wada, and writes the name of each color in its sample |

- `color` is the hue of the first section. The others are equally apart from it.
- After eight links, the tones of a section start again.
- With `wada`, each link receives the closest color of the dictionary, and none is used twice in a list of up to 159 links.

## Creatures to discover

In the `dex` theme, a creature lives in each link, and opening the link is finding it. It looks better with up to 12 sections and about 150 links.

```yaml
theme:
  name: dex
```

- Each section is a habitat, with creatures of its own type. Links side by side that start with the same word, such as "Open Graph Debugger" and "Open Graph Preview", are a family.
- Each section is also a house on the way at the top, and the explorer walks to the one being read.
- The sounds start turned off, and each visitor can turn them on.
- The links found are kept in the browser of each visitor, and nowhere else.
- A link keeps its creature when the list changes: the build reads it from the site that is online, when it knows the address. The action always knows it, and the command needs `--url`.
- There are 277 creatures. Longer lists repeat them.
- The drawings are from [Tuxemon](https://www.tuxemon.org), an open source game, and their licenses ask for credit. The site comes with a page, `credits.html`, that names who drew each one. Keep the link to it.

## A path to learn

The `trail` theme turns a list of courses, tutorials or books into a trail on a map, to follow from the first link to the last one. It suits lists that are already in the order of study.

```yaml
theme:
  name: trail
```

- Each section is a stage, and each link is a stop. The first stop that is neither done nor skipped is always at the top, with a button to go on.
- Visitors mark each stop as done themselves, because opening a course is not finishing it.
- A stop can also be skipped. It does not count as done, and a filter shows the ones that were skipped, to go back to them.
- The progress is kept in the browser of each visitor, and nowhere else.
- When a link changes of address, its stop is no longer marked as done.
- A list without an order, such as a catalog of tools, looks better in another theme.

## A subject at a glance

The `roadmap` theme draws the list as a diagram: the sections are on a trunk, and their subsections are boxes at both sides of it, with the links inside. It suits lists about a field of study, in which a section such as Art is divided into 2D, 3D and Animation.

```yaml
theme:
  name: roadmap
```

- A link opens its details beside it, with the button to visit the website.
- Visitors mark each link as done or skipped, as in [`trail`](#a-path-to-learn). Changing from one theme to the other keeps the progress of everyone.
- A box shows the first 5 links, and a button shows the others. A search shows everything that it finds.
- The sections open and close. On a phone the diagram is a tree in one column, and only the first section starts open.
- A list without subsections works too, but `trail` and `guide` say more about it.

## What is new, as messages

The `chat` theme shows the list as a messaging app: each section is a conversation, and each link is a message. When visitors come back, the links added since their last visit are unread messages. It suits lists that change often.

```yaml
theme:
  name: chat
  colors: green
```

| Setting | What it does |
| --- | --- |
| `colors` | The colors of the whole page: `plum`, `green`, `blue` or `mono`. `plum` by default. With `color`, the buttons and the news have a color of your own |
| `pattern` | What is behind the messages: `doodles`, small drawings of things of a list, or `none`. `doodles` by default |
| `favicons` | With `true`, each link has the icon of its website. A link to GitHub has the picture of who owns the repository |
| `images` | How many links of each conversation have their preview image, up to 50. `0` by default |
| `withoutImage` | A list of addresses of links that never have a preview image |

- Conversations with news come first, and their new links are at the end, after a line. Opening a conversation marks its links as read.
- What each visitor has seen is kept in their browser, and nowhere else. The first visit has nothing to compare with, so it shows no news.
- When a link changes of address, it is new again.
- Icons and images are downloaded when the site is generated, so visitors make no requests to other websites. It takes longer to generate, and the preview of the configurator does not have them. The images are the ones that each page has for when somebody shares it (`og:image`), so check that you can show them.
- What was found is written in `pictures.json`, beside the page. The next time, the pictures come from your own site, and only the links that are new are asked. Each picture is renewed after a month or so, and a website without one is asked again after a week.
- Each image is only loaded when the visitor gets near it. Images that are small, narrow or over 500 KB are left out, and so are the cards that GitHub draws for repositories without an image. Another link of the conversation gets the place.

## A search page

The `search` theme is for lists with hundreds or thousands of links. The first page only asks what the visitor wants, and the results come 20 at a time.

```yaml
theme:
  name: search
  favicons: true
```

- A word in the name of a link counts more than one in its description. Each result says its section, and links such as "(Demo, Source Code)" at the end of a description have a line of their own.
- The sections are tabs with the number of results in each. When one section has more than half of the list, the ones inside it are used instead.
- The search, the section and the page are in the address, so visitors can share what they found and go back.
- `favicons` gives each result the icon of its website, or the picture of who owns the repository in GitHub. They are downloaded when the site is generated, which takes some minutes the first time in a very long list. After that, only new links are asked. Without it, each result has an initial.

## A wall of pictures

The `moodboard` theme is for lists where visitors choose by the look: design inspiration, websites, portfolios, games. Each link shows the image that its website has for when somebody shares it (`og:image`), and a click opens it larger, with the others of the section one key away.

```yaml
theme:
  name: moodboard
  size: large
  images: 200
  withoutImage:
    - https://example.com
```

- A link without an image is a poster with its name, in the color of its section. In a list of websites, from a third to a half of the links are usually like that: some websites have no image, and others do not answer to programs. In a list of repositories almost all of them are, so another theme is better.
- `size` is how large the pictures start: `small`, `medium` (the default) or `large`. Visitors can change it.
- `images` is how many links, from the start of the list, look for an image. It is 300 by default, and each image takes about 120 KB in the repository of the site. `withoutImage` has the addresses of links that must not show theirs.
- Images are downloaded when the site is generated and kept for the next times. Check that you can show them. The preview of the configurator does not have them.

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
