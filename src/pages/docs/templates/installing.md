---
layout: ../../../layouts/Docs.astro
title: "Installing templates"
description: "Install a HappyView template into a project on disk or an instance's deployed project, upgrade it while keeping your edits, and remove it."
---

A template installs into a HappyView project: its files are merged into the project, its settings into `happyview.toml`, and the interpreters and libraries it needs are added. The project records the install in a `[templates]` entry, so a later version can upgrade it with a three-way merge that keeps your edits, and removing it takes out what it added.

Each template's page on this site lists what it brings: its XRPCs, lexicons, network lexicons, plugins, and variables. Its **Download** button fetches the package from the registry, and the same link works as a URL for the commands below.

## Into a project on disk

In a project `hpy` manages, add the template from its package:

```sh
hpy happyview template add bookmarks-1.0.0.tar.gz
```

`<package>` is a path to the `.tar.gz` or a URL. `hpy` runs the project's pinned HappyView to merge the package, then adds the interpreters and libraries the template names to `happyview.toml` and `happyview.lock`. Restart `hpy happyview dev` to load them, and deploy as usual.

| Command | What it does |
| --- | --- |
| `hpy happyview template add <package>` | Install a template, then add the plugins it needs. |
| `hpy happyview template upgrade <package>` | Move an installed template to a new version of its package, keeping your edits. |
| `hpy happyview template remove <id>` | Remove a template and the files it installed. `--keep-files` keeps every file as an ordinary project file instead. |
| `hpy happyview template list` | List the installed templates. |

`--sha256 <hash>` refuses a package with another hash. Templates need `hpy` 1.0.0-alpha.42 or later, on the `alpha` channel until 1.0.0 is out (`hpy channel alpha`).

### Conflicts

When a file the template installs already exists in the project with other contents, or an upgrade changes a file you've edited, the command writes a text conflict into the file with Git-style markers, `<<<<<<< project` and `>>>>>>> template <id> <version>`, for you to finish. A conflict that can't be marked, such as a lexicon file, stops the command until you settle it with a flag:

| Flag | What it does |
| --- | --- |
| `--keep <path>` | Keep the project's file. The template stops tracking it, and upgrades skip it. |
| `--replace <path>` | Take the template's file. |
| `--remove <path>` | On an upgrade or removal, delete the file. |

Each flag may be given more than once. A removal writes no markers: each file you changed, and each lexicon file, needs `--keep` or `--remove`. A lexicon's records stay either way.

## Into a running instance

With `--url`, the same commands change an instance's deployed project instead of the one on disk:

```sh
hpy happyview template add --url https://happyview.example.com \
  'https://api.happyproto.at/xrpc/at.happyproto.registry.getArtifact?did=…&name=bookmarks&version=1.0.0&kind=package'
```

The instance fetches the package itself, so the package must be a URL it can reach. It previews the install, shows you the files, conflicts, plugins, and backfills, and asks before it installs. `--backfill <nsid>` backfills a collection from the network, and `--accept-breaking` confirms an upgrade whose lexicon changes break records the instance already holds.

The instance records the change as a revision of its project. A later `hpy happyview deploy` that doesn't carry it is refused until you run `hpy happyview sync` to bring it into the project on disk.

The instance's admin API installs a template by its registry project as well as by URL, resolving a channel or version through the registry and checking the package against its CID. See [Templates](https://happyview.dev/docs/reference/admin/templates/) in the HappyView docs for the endpoints, the permissions each needs, and every conflict reason.

## With the happyview binary

The `happyview` binary works on any project directory, with or without `hpy`:

```sh
happyview template add . https://example.com/bookmarks-1.0.0.tar.gz
```

`add`, `upgrade`, `remove`, and `list` take the project root first, and the same `--sha256`, `--keep`, `--replace`, and `--remove` flags. The binary doesn't add plugins to the project: it prints the plugins and variables the template needs. See the [CLI reference](https://happyview.dev/docs/reference/cli/#happyview-template).

## Templates a new instance starts with

`HAPPYVIEW_DEFAULT_TEMPLATES` lists templates a new instance installs on its first boot, each a URL or a registry reference such as `did:plc:mo7vq4jbioxwafy5zkcc3eux/bookmarks@latest`. See [Default templates](https://happyview.dev/docs/reference/admin/templates/#default-templates) in the HappyView docs.

## What an install records

The project's `happyview.toml` gets a `[templates.<id>]` entry with the template's version and where it came from, and keeps a copy of the package in `.happyview/templates/` as the base the next upgrade or removal compares against. A file you chose to keep against the template is listed in the entry's `detached`, and upgrades leave it alone. [Installed templates](https://happyview.dev/docs/reference/admin/templates/#installed-templates) in the HappyView docs has the entry's fields.

## Variables

A template can declare script variables, such as which accounts to index. An install stores the values you give and the defaults of the rest; a required variable with no default has to be set before the template works. Set or change them later with `hpy happyview env`.
