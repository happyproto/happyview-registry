---
layout: ../../layouts/Docs.astro
title: "Registry docs"
description: "Install, write, and publish HappyView plugins and templates."
---

These pages cover the plugins and templates in the registry: installing them, writing your own, and publishing them with `hpy`. How HappyView itself runs a project, its scripts, and its admin API are in the [HappyView docs](https://happyview.dev/docs/).

## Plugins

A plugin is a WebAssembly module with a `manifest.json` that HappyView loads: an interpreter that runs scripts in one language, a library that scripts call, or an auth plugin that links an account on another platform.

- [Installing plugins](/docs/plugins/installing/): from the registry, a URL, environment variables, or the file system, and configuring their secrets.
- [Writing a plugin](/docs/plugins/writing/): the manifest, the exports each plugin type provides, and the host functions it imports.
- [Plugin SDK](/docs/plugins/sdk/): every manifest field and capability, the Rust SDK's macros, and the limits a plugin runs under.
- [Publishing a plugin](/docs/plugins/publishing/): `hpy.toml`, versions and channels, lifecycle events, and publishing from CI.

## Templates

A template is a versioned package of lexicons, scripts, jobs, and settings that installs into a HappyView project.

- [Installing templates](/docs/templates/installing/): into a project on disk or a running instance, and upgrading while keeping your edits.
- [Writing a template](/docs/templates/writing/): the package layout, `template.toml`, and checking, testing, and packing it.
- [Publishing a template](/docs/templates/publishing/): `hpy.toml` for a template, and publishing with `hpy`.
