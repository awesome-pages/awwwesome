# Your own theme

When none of the themes is what you want, write the page yourself. It is one HTML file beside `awwwesome.yml`, with marks where the data of the list goes:

```yaml
theme:
  file: theme.html
```

```html
<!doctype html>
<html lang="{{ site.language }}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
{% seo %}
</head>
<body>
<h1>{{ site.title }}</h1>
{% assign groups = site.groups | flatten %}
{% for group in groups %}
<h2>{{ group.title }}</h2>
<ul>
{% for item in group.items %}
<li><a href="{{ item.url }}">{{ item.title }}</a> {{ item.descriptionHtml | raw }}</li>
{% endfor %}
</ul>
{% endfor %}
</body>
</html>
```

The marks are [Liquid](https://liquidjs.com/tutorials/intro-to-liquid.html), the language of the templates of Jekyll: `{{ }}` writes a value, and `{% %}` are tags such as `for` and `if`. There is a complete page to start from in [examples/own-theme](../examples/own-theme).

- `file` takes the place of `name`. The page is only what you write: its styles, its scripts and its fonts.
- The search, the filters and the export of bookmarks belong to the themes. A page of your own does not have them.
- Add the file to the `paths` of the [workflow](publishing.md), so that changing it updates the site.
- A mistake in the file stops the build and says where it is, such as `theme.file: undefined filter: shout, line:12, col:5`.

## Data

A template reads `site` and `settings`. This is version 1 of the data: new versions of awwwesome add fields to it, and never change or remove one.

### `site`

| Field | Value |
| --- | --- |
| `title` | Title of the list, or the `title` of `awwwesome.yml` |
| `description` | Its description, when there is one |
| `language` | Language of the list, such as `en` |
| `repository` | `owner/repository`, when the list is on GitHub |
| `items` | Every link, in the order of `sortBy` |
| `groups` | What to show: the links in the groups of `groupBy` |
| `sections` | The sections of the list as groups, whatever the `groupBy` |
| `markers` | The markers worth filtering by |

### A link, in `items`

| Field | Value |
| --- | --- |
| `id` | A name of its own among the links, good for an `id` |
| `title` | Name of the link |
| `url` | Its address |
| `host` | Site of the address, such as `github.com` |
| `descriptionHtml` | The description, as markup that is already safe, in a `<p>`. Empty when there is none |
| `markers` | Its markers |
| `links` | Other links of the description, each with `title` and `url` |
| `sections` | Its section and the ones around it, from the outermost. Each has `id`, `title` and `index`, the position of the outermost one, from 0, to color by section |

### A group, in `groups` and `sections`

| Field | Value |
| --- | --- |
| `id` | A name of its own among the groups, good for an `id` |
| `title` | Title of the section, or name of the marker |
| `items` | The links that are directly in it |
| `children` | The groups inside it |
| `count` | Links in it and in its children |

### A marker, in `markers`

| Field | Value |
| --- | --- |
| `symbol` | Such as `🔓` |
| `label` | Its name in `read.markers`, when it has one |

### `settings`

Everything under `theme` in `awwwesome.yml`, as it was written. `groupBy` and `sortBy` mean the same as in every theme, and are `section` and `original` when left out. Any other name is yours, to adjust the page without editing it:

```yaml
theme:
  file: theme.html
  accent: "#0f766e"
```

```html
<style>
a { color: {{ settings.accent }}; }
</style>
```

## Tags and filters

Besides the ones of Liquid:

| Mark | What it does |
| --- | --- |
| `{% seo %}` | Writes the title, the description, the canonical address, the tags for social networks and the structured data, the same as in every theme. It goes in the `<head>` |
| `flatten` | Turns groups into a single list with the ones inside them, each with its `depth`, from 0. Liquid needs it in an `assign`, before the `for` |
| `raw` | Writes a value as markup. Everything else is escaped by itself, because many people write a list. Only `descriptionHtml` needs it, and `escape` is never needed |

A template is a single file: `include`, `render` and `layout`, which read other files, do not work.
