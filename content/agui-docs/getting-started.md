---
title: Get started
description: What to install, how to check an AGUI document, and how to run one in a web page.
group: Start here
order: 2
---

# Get started

You have three ways to use AGUI. Pick the one that matches what you want to do today.

| I want to... | Use | Install |
|---|---|---|
| Try AGUI now | The [playground](/agui-docs/playground) in your browser | Nothing |
| Check or build AGUI documents (by hand, in scripts, with an AI) | The `agui` command line tool | Rust |
| Show an AGUI UI in my own web app | The browser SDK (`packages/web` in the repository, called `@agui/web`) | Rust once, to build it; Node for your app |

## 1. Install the tool

The compiler is written in Rust, so you build it with Rust's package manager, `cargo`.

1. Install Rust from [rustup.rs](https://rustup.rs). This gives you `rustc` and `cargo`. AGUI needs a recent stable Rust (it is developed on 1.97).
2. Get the AGUI source and build:

```sh
git clone <your AGUI repository> agui
cd agui
cargo build --release
```

The program is now at `target/release/agui`. Add that folder to your `PATH`, or call it by its full path. Check it works:

```sh
target/release/agui
```

Run with no arguments, it prints its usage.

> There is no `cargo install agui` yet: AGUI is not published on crates.io. Until then you build from source.

### Optional extras

| Tool | Needed for | Install |
|---|---|---|
| **Node.js 20 or newer** | The helper tools, tests, the MCP server, Studio | [nodejs.org](https://nodejs.org) |
| `rustup target add wasm32-unknown-unknown` and `cargo install wasm-bindgen-cli` (same version as the `wasm-bindgen` crate, 0.2.130 today) | Building the browser runtime and the browser compiler | the two commands |
| **Google Chrome** | The browser tests (`node packages/web/test.mjs`) | [google.com/chrome](https://google.com/chrome) |
| **The `claude` CLI** | Running the eval and Studio against a real model | [claude.com/claude-code](https://claude.com/claude-code) |

You do **not** need Node, wasm tools or Chrome just to check and build documents.

## 2. Check your first document

Save this as `counter.json` (the same counter as the introduction):

```json
{
  "specVersion": "1",
  "state": { "count": { "type": "number", "initial": 0 } },
  "root": {
    "kind": "component", "name": "Stack",
    "children": [
      { "kind": "component", "name": "Text",
        "props": { "text": { "fn": "concat", "args": ["Count: ", { "bind": "state.count" }] } } },
      { "kind": "component", "name": "Button", "props": { "label": "Add" },
        "on": { "press": [{ "action": "state.update", "target": "count", "op": "inc" }] } }
    ]
  }
}
```

The compiler checks a document against a **registry** (the menu of allowed components). Two registries ship with AGUI, and solidUI serves its registry live. Check against the one in the repository:

```sh
agui check counter.json --registry registry/solidui/manifest.json
```

```
ok: no errors (0 warning(s))
```

Now break it. Change `"Button"` to `"Buton"` and run it again:

```
error[UI2001]: Component 'Buton' is not in registry 'solidui'
  --> /root/children/1/name
  = did you mean "Button"?
  = allowed: ["Accordion","Avatar","Badge","Button", ...]

1 error(s). Nothing written.
```

The exit code is 1, so scripts and CI notice.

That is the whole idea: the error says **where** (`/root/children/1/name`) and **what to do** (`Button`). An AI reads the same message and fixes its own mistake.

### Useful variations

```sh
# read the document from stdin (handy for scripts and for AI agents)
cat counter.json | agui check - --registry registry/solidui/manifest.json

# machine-readable answer: one JSON object, exit code 1 when there are errors
agui check counter.json --registry registry/solidui/manifest.json --json

# use a registry published as a link, pinned to an exact version by its hash
agui check counter.json --registry "https://your-site.com/agui/manifest.json#sha256=<hash>"

# only allow the document to talk to servers you trust
agui check counter.json --registry registry/solidui/manifest.json --allow-host api.example.com
```

The full list is in the [CLI reference](/agui-docs/reference-cli).

## 3. Build an artifact

`check` only validates. `build` also writes the **artifact**, the checked and frozen version the runtime runs:

```sh
agui build counter.json --registry registry/solidui/manifest.json --strip -o counter.artifact.json
```

```
ok: 3 nodes -> counter.artifact.json (sha256:af89bf45...)
```

## 4. Run it in a web page

The browser SDK holds the Rust runtime (as wasm) and a small DOM host. To build it from the repository:

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.130
./packages/web/build.sh
```

Then, in a page served over http (wasm cannot load from a `file://` address):

```html
<div id="app"></div>
<script type="module">
  import { mount, solidUi } from "/packages/web/index.mjs"; // serve the repository folder
  const artifact = await (await fetch("/counter.artifact.json")).text();
  await mount(document.getElementById("app"), artifact, solidUi);
</script>
```

`solidUi` is a ready set of plain-DOM components for the solidui registry. To draw with your own React or Solid components instead, see [Run AGUI in your own app](/agui-docs/tutorial-embed) and [Components](/agui-docs/tutorial-components).

## 5. Learn by doing

Work through the tutorials in order. Each one has an example you can edit and run on the page:

1. [Your first UI](/agui-docs/tutorial-first-ui)
2. [State and actions](/agui-docs/tutorial-state)
3. [Functions](/agui-docs/tutorial-functions)
4. [Show and hide](/agui-docs/tutorial-visibility)
5. [Lists](/agui-docs/tutorial-lists)
6. [API calls](/agui-docs/tutorial-api)
