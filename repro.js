// Renders src/App.vue on the server, then hydrates the HTML in jsdom.
// The client resolves the loader of B before the loader of A.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { JSDOM } from 'jsdom'
import { compileScript, parse } from 'vue/compiler-sfc'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'

const CLIENT_VUE = 'vue/dist/vue.runtime-with-vapor.esm-browser.js'

function build(name, ssr) {
  const { descriptor } = parse(readFileSync(`src/${name}.vue`, 'utf8'))
  let { content } = compileScript(descriptor, {
    id: name,
    inlineTemplate: true,
    templateOptions: { ssr },
  })
  if (!ssr) content = content.replaceAll(`from 'vue'`, `from '${CLIENT_VUE}'`)
  const file = `out/${name}.${ssr ? 'server' : 'client'}.js`
  writeFileSync(file, content)
  return import(`./${file}`).then(m => m.default)
}

const ids = root =>
  [...root.querySelectorAll('p')].map(p => `${p.id} (text ${p.textContent})`).join(', ')

mkdirSync('out', { recursive: true })

// Server: both loaders resolve at once.
const ServerChild = await build('Child', true)
globalThis.loadChild = async () => ServerChild
const html = await renderToString(createSSRApp(await build('App', true)))

// Client: B resolves first, then A.
const dom = new JSDOM(`<div id="app">${html}</div>`)
Object.assign(globalThis, { window: dom.window, document: dom.window.document })
for (const key of ['Node', 'Element', 'HTMLElement', 'SVGElement', 'Comment', 'Text']) {
  globalThis[key] = dom.window[key]
}
const warnings = []
console.warn = (...args) => warnings.push(args.map(String).join(' ').split('\n').slice(0, 3).join(' '))

const { createVaporSSRApp } = await import(CLIENT_VUE)
const ClientChild = await build('Child', false)
const resolvers = {}
globalThis.loadChild = name => new Promise(r => (resolvers[name] = () => r(ClientChild)))
const app = createVaporSSRApp(await build('App', false))
app.mount(dom.window.document.querySelector('#app'))
const tick = () => new Promise(r => setTimeout(r))
resolvers.B()
await tick()
resolvers.A()
await tick()

const server = new JSDOM(html).window.document
const client = dom.window.document
console.log(`server ids: ${ids(server)}`)
console.log(`client ids: ${ids(client)}`)
for (const warning of warnings) console.log(`warning: ${warning}`)
if (ids(server) !== ids(client) || warnings.length) {
  console.log('FAIL: the ids after hydration differ from the server HTML')
  process.exit(1)
}
console.log('PASS')
