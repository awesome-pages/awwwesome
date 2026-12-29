# Command line

> The package is not on npm yet.

```sh
awwwesome build path/to/the/list --out dist
```

It writes an `index.html` and its fonts, ready for GitHub Pages or any other host. Every link is in the page itself, so it can be read without JavaScript.

Visitors can search, filter and export the links, all or only the filtered ones, to a file that Chrome and other browsers import as bookmarks.

## Search engines

Every theme writes the same title, description, structured data and tags for social networks, one main heading, sections as headings and every link in the page itself.

The canonical address, `sitemap.xml` and `robots.txt` need to know where the site will be:

```sh
awwwesome build path/to/the/list --out dist --url https://owner.github.io/list/
```
