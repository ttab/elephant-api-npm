// The package's subpath exports, derived from proto/: one per proto file, named by the file,
// or by its directory when the file is a service.proto. A v1 directory is dropped from the
// name, any later version kept, so `./collab` cannot silently become a different API. A
// versioned service whose name a proto outside a version directory already has keeps its v1:
// `elephant/user/v1` is `./user/v1`, beside the flat `user` package's `./user`.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

function protos(dir, root = dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return protos(path, root)
    return entry.name.endsWith('.proto') ? [relative(root, path).split(sep).join('/')] : []
  })
}

export function subpathOf(proto, { keepV1 = false } = {}) {
  const parts = proto.replace(/\.proto$/, '').split('/')
  const stem = parts.pop()
  if (stem !== 'service') return stem
  if (parts.at(-1) === 'v1' && !keepV1) parts.pop()
  const version = /^v\d+$/.test(parts.at(-1) ?? '') ? parts.pop() : undefined
  const name = parts.at(-1)
  if (name === undefined) throw new Error(`${proto}: a service.proto needs a directory`)
  return version === undefined ? name : `${name}/${version}`
}

function versioned(proto) {
  return proto.split('/').slice(0, -1).some((part) => /^v\d+$/.test(part))
}

export function exportsFor(protoDir) {
  const all = protos(protoDir).sort()
  const flat = new Set(all.filter((proto) => !versioned(proto)).map((proto) => subpathOf(proto)))
  const entries = new Map()
  for (const proto of all) {
    const keepV1 = versioned(proto) && flat.has(subpathOf(proto))
    const name = subpathOf(proto, { keepV1 })
    if (entries.has(name)) {
      throw new Error(`${proto} and ${entries.get(name)} both export ./${name}`)
    }
    entries.set(name, proto)
  }
  const exports = {}
  for (const [name, proto] of [...entries].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const base = `./dist/${proto.replace(/\.proto$/, '_pb')}`
    exports[`./${name}`] = { types: `${base}.d.ts`, default: `${base}.js` }
  }
  exports['./package.json'] = './package.json'
  return exports
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pkgDir = join(fileURLToPath(import.meta.url), '..', '..')
  const manifest = join(pkgDir, 'package.json')
  const pkg = JSON.parse(readFileSync(manifest, 'utf8'))
  pkg.exports = exportsFor(join(pkgDir, 'proto'))
  writeFileSync(manifest, `${JSON.stringify(pkg, null, 2)}\n`)
}
