---
layout: ../../../layouts/Docs.astro
title: "Writing a template"
description: "Build a HappyView template: the package layout, template.toml, the settings and files it may carry, and checking, testing, and packing it."
---

A template is a versioned piece of a HappyView project: lexicons, scripts, jobs, and the `happyview.toml` settings for them, published as a `.tar.gz` package. Installing one merges its files into a project, adds the interpreters and libraries it needs, and records it so a later version can upgrade it and keep the operator's edits.

The quickest start is [happyproto/template-starter](https://github.com/happyproto/template-starter): a working example in TypeScript, checks on every pull request, and a release workflow. The official templates in [happyproto/templates](https://github.com/happyproto/templates) are worked examples.

## The package

```text
template.toml        the manifest
happyview.toml       the settings it adds
src/                 the files it installs
tests/               its tests; never installed
README.md            shown on its registry page and in the install preview
LICENSE
```

A package may also hold other Markdown files at its top level. Anything else outside `src/` and `tests/` is refused, including `.happyview/` build output and `.env` files; a template declares [variables](#variables) instead. An `hpy.toml` beside `template.toml` is read by `hpy` when [publishing](/docs/templates/publishing/) and stays out of the package.

A package is at most 5 MiB.

### Files under src/

A template's files go under `src/lexicons/`, `src/jobs/`, `src/labels/`, `src/hooks/`, `src/identity/`, `src/account/`, `src/repo/`, or `src/lib/templates/<id>/`. Shared modules go in `src/lib/templates/<id>/`, named for the template's id, so two templates can't collide.

A query or procedure is a lexicon plus a script beside it with the same name, such as `listNotes.json` and `listNotes.ts`. A script for a lexicon the template doesn't bundle must name one the template declares in `[network_lexicons] include`.

Refer to lexicons other people publish rather than copying them: add their NSIDs to `[network_lexicons] include` in the package's `happyview.toml`. A template can't both bundle a lexicon and declare it as a network lexicon.

[Scripts](https://happyview.dev/docs/getting-started/scripts/) and [Project structure](https://happyview.dev/docs/getting-started/project-structure/) in the HappyView docs cover how a project's files are laid out and what a script receives.

### happyview.toml

The package's `happyview.toml` may set only `[lexicons]`, `[scripts]`, `[network_lexicons]`, `[labels]`, `[jobs]`, and `[caches]`. It can't set `[interpreters]` or `[libraries]`: name the plugins under `[requires]` in `template.toml` instead. `[templates]` is written by the install, and `[modules]` isn't supported in templates yet.

## template.toml

```toml
[template]
id = "bookmarks"                   # 1 to 64 of a-z, 0-9, and -
name = "Bookmarks"
version = "1.0.0"
license = "MIT"
happyview = ">=3.0.0-beta.60"      # the HappyView versions it installs on

[requires.interpreters]
happyview-lua = { did = "did:plc:mo7vq4jbioxwafy5zkcc3eux", version = ">=0.1.0" }

[requires.libraries]
happyview-db = { did = "did:plc:mo7vq4jbioxwafy5zkcc3eux", version = ">=1.0.0" }

[variables.BOOKMARKS_SCOPE]
description = "Which accounts to index."
default = "all"
required = true

[clients]
scopes = ["include:community.lexicon.bookmarks.authFull"]

[backfill."community.lexicon.bookmarks.bookmark"]
note = "Indexes every bookmark on the network."
```

Every table refuses keys it doesn't know.

### [template]

| Key | What it is |
| --- | --- |
| `id` | 1 to 64 of `a-z`, `0-9`, and `-`. Unique among your templates, and the name of its registry project. |
| `name` | The name people see. |
| `version` | A semantic version. Publishing refuses a version that differs from this one. |
| `license` | The package's license, such as `MIT`. |
| `happyview` | A version range: the HappyView versions it installs on. |

### [requires]

`[requires.interpreters]` and `[requires.libraries]` name each plugin the template's scripts need, by registry project name, with its publisher's `did` and a `version` range. An install adds each one that isn't installed yet, from the registry.

### Variables

Each `[variables.<NAME>]` is a script variable the template reads as `ctx.env`. Names are uppercase letters, digits, and `_`, starting with a letter. Each has a `description`, an optional `default`, and `required`. An install stores the values the operator gives, and the defaults of the rest. A required variable with no default has to be given before the template installs.

### [clients]

`scopes` lists the OAuth scopes an API client should request to call the template's procedures. The install preview shows them to the operator.

### Backfill

`[backfill."<nsid>"]` offers the operator a backfill choice for that lexicon, with a `note` saying what it indexes. The NSID must be one the template bundles or declares. The choice's default is the fragment's `[lexicons."<nsid>"] backfill`, or off when the fragment doesn't set one. For a network lexicon, the choice applies when the install first tracks it: the backfill starts then, as it does for a network lexicon added in the dashboard. A network lexicon the instance already tracks keeps its settings, and no backfill starts.

## Check, test, and pack

The `happyview` binary checks a package the way an install reads it. `<package>` is a package directory or a `.tar.gz`.

| Command | What it does |
| --- | --- |
| `happyview template check <package>` | Read the package, check its manifest, fragment, and paths, and build it as a project. Exits `0` when it builds, `1` when it doesn't, and `2` when the check can't run. |
| `happyview template test <package> [filter]` | Run the package's `tests/` against it, as `happyview test` runs a project's. |
| `happyview template pack <package> --out <file>` | Check and build the package, write it as a `.tar.gz`, and print what it holds as JSON: its manifest's facts, lexicons, network lexicons, script triggers, variables, `sha256`, and size. `hpy registry template publish` runs this to build what it publishes. |

Each takes `--plugin <dir>` for a plugin directory the scripts need to build, as `happyview check` does. See the [CLI reference](https://happyview.dev/docs/reference/cli/#happyview-template).

The binary comes with each [HappyView release](https://github.com/gamesgamesgamesgamesgames/happyview/releases); the template starter's `scripts/fetch-tools.sh` downloads it into `.tools/bin/`.

To call the template's XRPCs while you work on it, install it into a local project and run it:

```sh
hpy happyview create --name .dev
happyview template add .dev path/to/template
cd .dev && hpy happyview dev
```

After changing the template, `happyview template upgrade .dev path/to/template` brings the changes in.

## Next steps

- [Publishing a template](/docs/templates/publishing/): release it to the registry with `hpy`
- [Installing templates](/docs/templates/installing/): what an install does to a project, and how upgrades keep edits
