# Publish your list

The [configurator](https://awwwesome.pages.dev) leads you through these steps, with the files already filled in:

1. In the settings of the repository, open **Pages** and choose **GitHub Actions** as the source.
2. Add `awwwesome.yml` beside the README. Without it, the site uses the `classic` theme.
3. Add `.github/workflows/site.yml`, which publishes the site as soon as it is there:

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

From then on, every change to the list updates the site. In pull requests the site is only built, which shows problems before they are merged.

The list can be any Markdown file. Say which one in `awwwesome.yml`, and add it to the `paths` of the workflow:

```yaml
source: docs/README.md # or the full address of a file, such as https://example.com/list.md
```

A list that is in another place does not start the workflow when it changes. Add a `schedule` to update the site from time to time.

The file of [your own theme](own-theme.md) and the one with [your own tags for the head](settings.md#your-own-tags-in-the-head), if the site has them, also go in the `paths`.

## Inputs of the Action

| Input | Meaning |
| --- | --- |
| `folder` | Folder with the README and `awwwesome.yml`. The root by default |
| `url` | Address of the site, if it is not the one of GitHub Pages |
| `deploy` | `false` only builds the site, in the folder of the output `folder`, to publish it elsewhere |
