# Vue Vapor: `useId` in async components does not match the server

Vue `3.6.0-rc.17`, Vapor mode.

`src/App.vue` renders two async components, `A` and `B`. Each one loads `src/Child.vue`, which renders `useId()`. The server renders `A` with `v-0-0` and `B` with `v-1-0`. The client hydrates the HTML, and the loader of `B` resolves before the loader of `A`. Then the client gives `B` the id `v-0-0` and `A` the id `v-1-0`, and Vue warns about hydration mismatches.

## Run

```sh
pnpm i && pnpm repro
```

`repro.js` compiles the components with `vue/compiler-sfc`, renders them with `vue/server-renderer`, and hydrates the HTML in jsdom with `vue.runtime-with-vapor.esm-browser.js`. It exits with code 1 when the ids differ.

Output:

```
server ids: v-0-0 (text v-0-0), v-1-0 (text v-1-0)
client ids: v-1-0 (text v-1-0), v-0-0 (text v-0-0)
warning: [Vue warn]: Hydration attribute mismatch on [object HTMLParagraphElement]    - rendered on server: id="v-1-0"   - expected on client: id="v-0-0"
warning: [Vue warn]: Hydration text mismatch in [object HTMLParagraphElement]    - rendered on server: "v-1-0"   - expected on client: "v-0-0"
warning: [Vue warn]: Hydration attribute mismatch on [object HTMLParagraphElement]    - rendered on server: id="v-0-0"   - expected on client: id="v-1-0"
warning: [Vue warn]: Hydration text mismatch in [object HTMLParagraphElement]    - rendered on server: "v-0-0"   - expected on client: "v-1-0"
FAIL: the ids after hydration differ from the server HTML
```

The same app with `defineAsyncComponent` and `createSSRApp` (no Vapor) gives the server ids in every order.

## Cause

`markAsyncBoundary` gives each async wrapper a `useId` prefix from a counter of its parent. The server calls it in the setup of each wrapper, in tree order. During hydration, the Vapor runtime runs the setup of the wrapper only after its loader resolves. So the client counts the wrappers in the order in which the loaders resolve.

## Fix

Issue: https://github.com/Hebilicious/core/issues/1

Pull request: https://github.com/Hebilicious/core/pull/2 (into the `minor` branch, where the Vapor code is)
