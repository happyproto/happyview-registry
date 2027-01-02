# registry.happyproto.at

The HappyView registry, for browsing: what the registry is, every plugin, what it can do, and an Install button that opens it on your own instance's dashboard; and every template, with what it adds to a project.

The site is a static shell. Plugin data comes from the registry (`https://api.happyproto.at/xrpc/`) in the browser on each visit, so a newly published plugin or version shows up without a deploy.

## Pages

- `/`: what the registry is, with a block for plugins and one for templates. An old plugin search link, `/?q=…`, `/?type=…`, or `/?retired=…`, goes on to `/plugins/` with its query string.
- `/plugins/`: every plugin, with search, a type filter, and retired plugins on request. The filters are kept in the query string.
- `/plugins/<did or handle>/<name>/`: one plugin. Every such path is the same file, `/plugins/view/index.html`, served by a 200 rewrite in `dist/_redirects` (see `src/integrations/shell.ts`). The dev server does the same rewrite.
- `/templates/`: every template, with search, a kind filter, and retired templates on request.
- `/templates/<did or handle>/<name>/`: one template: its facts, screenshots, the XRPCs, lexicons, and plugins it brings, its variables, and its versions. These paths share `/templates/view/index.html` the same way.
- `/docs/`: installing, writing, and publishing plugins and templates. Each page is Markdown in `src/pages/docs/`, laid out by `src/layouts/Docs.astro`, and listed in the docs nav in `src/docs-nav.ts`.

## Install

Install opens `<plugins page>/add/<did>/<name>`, HappyView's install screen for a registry plugin, which shows the plugin's permissions and asks before installing. The reader gives their instance URL once; it's kept in `localStorage` (`src/lib/instance.ts`). An instance URL gets `/dashboard/plugins`. A URL whose path ends in `/plugins` is used as it is, and a URL elsewhere inside a dashboard is cut back to that dashboard's plugins page.

Someone signed in to the HappyProto dashboard also gets their projects as one-click choices. The dashboard lists them in the `hp_instances` cookie on happyproto.at, as `v1:` and base64url JSON of `{ name, pluginsUrl }` entries. Any happyproto.at page can write that cookie, so `src/lib/happyproto.ts` checks every entry and accepts only plugins pages on `https://dashboard.happyproto.at`. Without the cookie, the dialog asks for an instance URL alone.

## Develop

```sh
bun install
bun run dev      # http://127.0.0.1:5861
bun run test
bun run check
bun run build
```

## Deploy

`.github/workflows/deploy.yml` builds and deploys `dist/` to wisp.place with `wispctl`. It runs on every push to `main`, and by hand. It needs the `WISP_HANDLE` and `WISP_SITE` variables and the `WISP_APP_PASSWORD` secret.

Each pull request that is ready for review gets a preview site, `pr-<sha7>`, from `.github/workflows/preview.yml`, and `preview-cleanup.yml` deletes its previews once it's merged or closed. Previews need the `WISP_PREVIEW_CLAIM` variable too, and are off until it's set.
