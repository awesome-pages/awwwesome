# Development

The list is read by [@awesome-pages/parser](https://github.com/awesome-pages/parser), which for now is linked from `../parser` and has to be built there first.

```sh
pnpm install
pnpm test
pnpm build     # also writes the files of the action, which are committed
pnpm preview   # the example in every theme, at http://127.0.0.1:5300
```

A theme is a file in `src/themes` with what it is good for (`uses`), its defaults, its own settings, its CSS and a function that draws the page. Search, filters and shortcuts come from `src/client` through `data-*` attributes. A theme for a few links, such as `profile`, leaves them out with `hasTools: false`.

What a theme draws is the `SiteV1` of `src/site.ts`. [Themes that other people write](own-theme.md) read it too, through `src/template.ts`, so its fields are only added, never changed or removed.

## How it is organized

| Folder | What's in it |
| --- | --- |
| `src` | Reads the configuration, renders the site and writes the files. `src/themes` has the themes, and `src/client` the code that runs in the published site |
| `app` | The configurator, at [awwwesome.pages.dev](https://awwwesome.pages.dev) |
| `action` | The compiled GitHub Action, written by `pnpm build` |
| `scripts` | Pictures, logo, previews and the measure of the suggested themes |
| `examples` | The list used by the pictures of the themes, a theme to start your own from, and a page of the `profile` theme |

## Adding a theme

A new theme should bring a new use, and not only another look. It needs:

1. Its file and its CSS in `src/themes`, and its place in `src/themes/index.ts`, which is the order they are offered in.
2. `uses`, for the filters of the configurator, and `suits`, for the suggestions: see [Suggested themes](#suggested-themes).
3. A real list that shows it well, in `app/src/examples.ts`, and its pictures: see [Pictures](#pictures).
4. A row in the table of [settings.md](settings.md), with a section there if it has settings of its own, and the new amount of themes in the two places of the README that say it.
5. `pnpm test`, which checks in every theme what search, filters and groups need from the page, and `pnpm build`, for the files of the action.

## Configurator

The page in `app` writes `awwwesome.yml` for you. It starts from a public repository or from the bookmarks file that browsers export, which it turns into a `README.md` without sending it anywhere. The preview is made from the same file, and **Add to my repository** opens GitHub with it filled in.

```sh
pnpm app         # http://127.0.0.1:5301
pnpm app:build   # static files in dist-app
```

The preview cannot download the pictures of the websites, so a theme that depends on them has a demo, linked from its settings and from the showcase. The demos are not in the repository. Make them before publishing the configurator:

```sh
pnpm build && node scripts/demos.mjs   # app/public/demos, that pnpm app:build copies
```

## Suggested themes

Each theme says which lists it is suggested for, in `suits`, in its own file. A new theme only needs its own:

```ts
suits: [
	{
		by: 'subject',
		score: 84,
		when: ({ title }) => GAMES.test(title),
		reason: 'It is about games, and each section becomes a level of one',
	},
],
```

| Field | What it is |
| --- | --- |
| `by` | What makes the theme suit: `need` for what a list cannot do without, as search in a very long one, `subject` for what the list is about, and `shape` for how it is, whatever the subject |
| `score` | From 1 to 100. Who comes first when several themes suit a list by the same thing, so no two of them can have the same |
| `when` | Tells if the theme suits, from what `ListFacts` has: the title and the description, how many links and sections there are, and how many links have a description, are papers or are websites |
| `reason` | What is shown to who chooses. It can be a function, to say the numbers of the list |

For the score, find the themes that yours should come before and after, with real lists:

```sh
node scripts/suits.mjs          # how often each theme is suggested
node scripts/suits.mjs arcade   # what the suits of one theme do
```

For a theme, it tells how many lists each of its `suits` is true for, in how many the theme is the first suggestion, which themes it takes that place from, which ones it loses to, and 40 of the lists where it comes first. Then:

1. Read those lists. If the theme does not suit some of them, make `when` narrower: "deep learning" is not a list to learn from, and "stools" is not "tools". If it suits lists that it does not get, look at who it loses to.
2. Choose the score from who should win when both suit the same list, and not from how much you like the theme. A theme made for one subject comes before the ones for a broad subject.
3. Run `pnpm test`. If it names lists of `test/checked-lists.json`, the theme took their first suggestion: add its name to the `suits` of the ones it really suits, and for the others go back to the first step.

| Score | For |
| --- | --- |
| 80 to 100 | A narrow subject or a rare shape, that the theme was made for: colors, games, a list of 8 links |
| 50 to 79 | A broad subject or a common shape: tools, things to read, many sections |
| 1 to 49 | Any list |

`app/src/suggest.ts` only puts them in order, and knows no theme by its name: first what the list cannot do without, then the best theme for what it is about, the best for how it is, the next one for what it is about, and the others for how it is. A theme with an empty `suits` is never suggested.

`scripts/lists.jsonl` has what the themes ask about 3,391 awesome lists, as they were on GitHub in December 2026. `test/checked-lists.json` has 200 of them with the themes that suit each one, judged by hand, and the tests tell when a change takes the first suggestion from one of them.

## Pictures

They need Chrome and macOS, after `pnpm build`:

```sh
node scripts/thumbnails.mjs   # the themes, in the first page
node scripts/showcase.mjs     # the lists of the showcase, as they are on GitHub now, and the picture of the README
node scripts/logo.mjs         # logo, icons and the image of shared links
```

## Icons

The `toolbox` theme draws the icons of [Lucide](https://lucide.dev), which are inside the compiled files. After updating `lucide-static`, run `node scripts/icon-aliases.mjs` to keep the former names working, and copy its license to `THIRD-PARTY-LICENSES.md`.
