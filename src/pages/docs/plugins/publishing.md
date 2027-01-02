---
layout: ../../../layouts/Docs.astro
title: "Publishing a plugin"
description: "Publish a HappyView plugin to the registry with hpy: hpy.toml, the registry project, versions and channels, lifecycle events, and publishing from CI."
---

Plugins are published with [`hpy`](https://happyview.dev/docs/getting-started/installation/) to your own atproto repository, as `software.release` records the registry indexes. The registry, and every HappyView instance that reads it, sees a new version once it has copied the version's files from your PDS.

The quickest start is [happyproto/plugin-starter](https://github.com/happyproto/plugin-starter): a library plugin with tests that run it inside HappyView, and a release workflow that publishes from `main`, `beta`, and `alpha`.

## hpy.toml

Beside `manifest.json`, an `hpy.toml` describes the project and each release:

```toml
[project]
name = "my-plugin"              # default: the manifest's id
display_name = "My plugin"      # default: the manifest's name
description = "What it does."   # default: the manifest's description
keywords = ["search"]
authors = [{ name = "Your Name", email = "you@example.com" }]
security = [{ url = "https://github.com/you/my-plugin/security/advisories/new" }]
icon = { path = "icon.png", alt = "My plugin's logo" }

[release]
license = "MIT"
changelog = "CHANGELOG.md"      # this version's entry is published with it

[release.sections]
description = "DESCRIPTION.md"  # a path, or { text = "…" }
installation = "INSTALL.md"
security = "SECURITY.md"

[release.requires]
"env:happyview" = ">=3.0.0-beta.56"

[release.artifacts]
banner = { path = "banner.png" }
screenshots = [{ path = "screenshot.png", alt = "The settings tab" }]

[build]
command = "cargo build --target wasm32-unknown-unknown --release"
wasm = "target/wasm32-unknown-unknown/release/my_plugin.wasm"
```

| Key | What it does |
| --- | --- |
| `[project] name` | The project name: 1 to 64 lowercase letters, digits, and interior hyphens. Unique among your own projects. |
| `[project] display_name`, `description` | The name people see, up to 64 characters, and a one-line description, up to 300. |
| `[project] keywords` | Up to 20, each up to 32 characters. |
| `[project] authors` | At least one, each with a `name` and an optional `email` and `url`. |
| `[project] security` | At least one contact, each a `url` or an `email`. A plugin runs as native code in an operator's process, so the registry won't take a project without one. |
| `[project] icon` | An image of up to 1 MB. It belongs to the project, not to one release. |
| `[release] license` | The release's license, such as `MIT`. |
| `[release] changelog` | A Markdown file. The entry for the version being published goes out with it. |
| `[release.sections]` | Long-form text for the plugin's page, each a path to a Markdown file or `{ text = "…" }`. `description` is required; `installation` and `security` are optional. |
| `[release.requires]` | What the release needs, as version ranges: `env:happyview` for HappyView itself, or another project by its `at://<did>/software.release.project/<name>` URI. |
| `[release.artifacts]` | A `banner` and up to 8 `screenshots`, each PNG, JPEG, WebP, GIF, or AVIF of up to 1 MB, with optional `alt` text. |
| `[build] command` | Run before publishing, unless `--no-build` is given. |
| `[build] wasm` | The built module, when `hpy` can't find it from the manifest's `wasm_file`. |

## Sign in

```sh
hpy registry login
```

`hpy` signs in with your atproto account through your browser, and keeps the session in the system keychain, or in a file only you can read when there's no keychain. `hpy registry whoami` shows who you're signed in as, and `hpy registry logout` forgets the session.

## Create the project

```sh
hpy registry plugin init
```

`init` writes `hpy.toml`'s `[project]` table and creates the project in the registry. It asks for what its flags don't give: `--name`, `--display-name`, `--description`, and the repeatable `--author` (`Name <email> (url)`), `--security`, and `--keyword`. `--local-only` writes `hpy.toml` without creating the project.

Once the project exists:

| Command | What it does |
| --- | --- |
| `hpy registry plugin show` | Show the project as the registry has it. |
| `hpy registry plugin edit` | Change the project. The fields you give replace the stored ones, and the authors, security contacts, and keywords you give are added. `--remove-keyword` takes one away. |
| `hpy registry plugin pull` | Copy the project from the registry into `hpy.toml`'s `[project]`. |

Each takes `--name <name>`, the project name. Its default is `hpy.toml`'s `[project] name`, then the id in `manifest.json`.

## Publish a version

```sh
hpy registry plugin publish
```

`publish` runs `[build] command`, checks the manifest and `hpy.toml`, shows what it's about to publish, and asks before it writes anything. It uploads the module, the manifest, and any images to your PDS, and records the version.

| Flag | Default | What it does |
| --- | --- | --- |
| `--wasm <path>` | found from `hpy.toml` and the manifest | The built `.wasm` module, relative to the plugin's directory (`-C`). |
| `--version <version>` | `manifest.json`'s version | The version to publish. |
| `--track <latest\|beta\|alpha>` | `latest` for a stable version, else the prerelease's name | The channel to move to this version. |
| `--promote <from-version>` | none | Publish an already published version's artifact as `--version` instead of building one, such as a tested prerelease as the stable release. |
| `--dry-run` | off | Check everything and print what would be published, without publishing. |
| `--no-build` | off | Skip `[build] command`. |
| `--wait` | off | Wait until the registry has copied the version's files. |
| `-y`, `--yes` | off | Don't ask for confirmation. |

A published version can't change. Publishing the same version again with a different module is refused; bump the version instead.

### Channels

A project has up to three channels, `latest`, `beta`, and `alpha`, each pointing at one version. An instance that installs a plugin follows a channel, and is offered an update when the channel moves. `--track` picks which channel a publish moves: by default a stable version such as `1.2.0` moves `latest`, and a prerelease such as `1.3.0-beta.1` moves `beta`.

`hpy registry plugin status [version]` shows what the registry knows about your versions: which channels point where, and whether the registry has copied each version's files.

## Lifecycle events

```sh
hpy registry plugin lifecycle 1.0.0 endOfSupport --reason "Upgrade to 2.x"
```

A lifecycle event tells people running a version what its future is. The registry turns it into the version's state, which HappyView and this site show with your reason. Some states stop new installs; none of them turns off a plugin that's already running. See [Lifecycle states](/docs/plugins/installing/#lifecycle-states).

`lifecycle` takes a version and an event, or only an event with `--project` for the whole project. The events are `endOfDevelopment`, `endOfSupport`, `supersededBy`, `endOfDistribution`, and `endOfLife`.

| Flag | What it does |
| --- | --- |
| `--project` | The event is about the whole project rather than one version. |
| `--kind <kind>` | What kind of event it is, in your own words, such as `security`. |
| `--reason <text>` | Why, for the people running it. |
| `--superseded-by <version>` | The version to move to, with `supersededBy`. |
| `--withdraw <status-uri>` | Withdraw a status recorded in error, by its `at://` URI. |
| `--name <name>` | The project name. |
| `-y`, `--yes` | Don't ask for confirmation. |

## Publish from CI

```sh
hpy registry login --export
```

`--export` signs in and prints a credential instead of saving it. Store it as a secret named `HPY_CREDENTIAL`, and `hpy` in CI publishes with it. It's a session of its own: signing out on your computer doesn't end it, and you can revoke it without touching your other sessions. If it expires or is revoked, publishing fails with `your session has expired or was revoked`; export a new one and replace the secret.

The [plugin starter](https://github.com/happyproto/plugin-starter)'s workflow shows the whole flow: it works out the next version from conventional commits, stamps it into `manifest.json`, builds the module, cuts a GitHub release, and publishes that version with `hpy`, creating the registry project from `hpy.toml` the first time.

## Reference

Every `hpy` command, configuration key, and exit code is in the [CLI reference](https://happyview.dev/docs/reference/cli/#hpy).
