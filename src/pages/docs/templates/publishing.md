---
layout: ../../../layouts/Docs.astro
title: "Publishing a template"
description: "Publish a HappyView template to the registry with hpy: hpy.toml, packing with HappyView, versions and channels, and publishing from CI."
---

Templates are published with [`hpy`](https://happyview.dev/docs/getting-started/installation/) to your own atproto repository, as `software.release` records the registry indexes, the same way as [plugins](/docs/plugins/publishing/). `hpy registry template publish` needs `hpy` 1.0.0-alpha.42 or later, on the `alpha` channel until 1.0.0 is out (`hpy channel alpha`).

The [template starter](https://github.com/happyproto/template-starter) has a release workflow that cuts a GitHub release with the package attached on every merge to `main`, `beta`, or `alpha`.

## hpy.toml

Beside `template.toml`, an `hpy.toml` describes the registry project and each release. It stays out of the package.

```toml
[project]
display_name = "Bookmarks"       # default: template.toml's name
description = "Save and list bookmarks."
kind = "social"
keywords = ["bookmarks"]
authors = [{ name = "Your Name", email = "you@example.com" }]
security = [{ url = "https://github.com/you/bookmarks/security/advisories/new" }]
icon = { path = "icon.png" }

[release]
changelog = "CHANGELOG.md"

[release.sections]
installation = "INSTALL.md"

[release.artifacts]
screenshots = [{ path = "screenshot.png", alt = "The bookmarks list" }]
```

A template's project is named by its id, so `[project] name`, when set, must match `template.toml`'s `id`. `[project] kind` says what the template is for, in up to 64 characters, and this site filters templates by it. The other `[project]` keys are the same as a [plugin's](/docs/plugins/publishing/#hpytoml), including at least one author and one security contact: a template's scripts run on an operator's instance.

Some of a plugin's keys come from elsewhere for a template:

- The license, the HappyView requirement, and the plugins it needs come from `template.toml`. `hpy` refuses `[release] license` and `[release.requires]` in a template's `hpy.toml`.
- The description on its page is the package's `README.md`, unless `[release.sections] description` is set.
- A template release has no banner. Up to 8 screenshots are allowed.

## Publish a version

```sh
hpy registry login
hpy registry template publish -C template
```

`publish` runs in the directory that holds `template.toml`, or the one `-C` names. It downloads a HappyView release whose version is within `template.toml`'s `happyview` range, runs its `happyview template pack` to check and build the package, and publishes what HappyView packed, so the facts on the template's page (its lexicons, scripts, variables, and plugins) are the ones HappyView reads. It shows what it's about to publish and asks before it writes anything.

The first publish creates the template's registry project from `hpy.toml`'s `[project]`. Later publishes update the project when `[project]` has changed.

| Flag | Default | What it does |
| --- | --- | --- |
| `--version <version>` | `template.toml`'s version | The version to publish. It must be `template.toml`'s version. |
| `--track <latest\|beta\|alpha>` | `latest` for a stable version, else the prerelease's name | The channel to move to this version. |
| `--happyview-version <version>` | the newest release in range with a binary for this machine | The HappyView whose `template pack` packs the template. |
| `--plugin <dir>` | none | A plugin directory the template's scripts need to build. Repeatable. |
| `--dry-run` | off | Check everything and print what would be published, without publishing. |
| `--wait` | off | Wait until the registry has copied the version's files. |
| `-y`, `--yes` | off | Don't ask for confirmation. |

A package is at most 5 MiB. A published version can't change: publishing the same version again with a different package is refused, so bump the version in `template.toml`.

## Publish from CI

```sh
hpy registry login --export
```

Store what it prints as a secret named `HPY_CREDENTIAL`, and `hpy` in CI publishes with it. See [Publish from CI](/docs/plugins/publishing/#publish-from-ci) for how that credential behaves.

## After publishing

The template's page on this site shows the new version once the registry has indexed it. Operators install it from the package, as [Installing templates](/docs/templates/installing/) describes.
