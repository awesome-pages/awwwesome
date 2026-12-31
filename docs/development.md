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
| `scripts` | Pictures, logo and previews |
| `examples` | The list used by the pictures of the themes, a theme to start your own from, and a page of the `profile` theme |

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

The themes suggested for a list come from the rules in `app/src/suggest.ts`, in two parts: what the list is about (its title, a bit of its description, and whether its links are papers) and how it is (how many links and sections it has, and how many links have a description). The first suggestion of each part comes first. They were checked against 3,391 awesome lists. A new theme that suits a kind of list better than the others needs a rule there.

## Pictures

They need Chrome and macOS, after `pnpm build`:

```sh
node scripts/thumbnails.mjs   # the themes, in the first page
node scripts/showcase.mjs     # the lists of the showcase, as they are on GitHub now, and the picture of the README
node scripts/logo.mjs         # logo, icons and the image of shared links
```

## Icons

The `toolbox` theme draws the icons of [Lucide](https://lucide.dev), which are inside the compiled files. After updating `lucide-static`, run `node scripts/icon-aliases.mjs` to keep the former names working, and copy its license to `THIRD-PARTY-LICENSES.md`.
