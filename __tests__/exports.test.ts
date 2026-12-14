import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { create, type DescService } from '@bufbuild/protobuf'
import { createClient, createRouterTransport } from '@connectrpc/connect'
import { exportsFor, subpathOf } from '../scripts/exports.mjs'
import {
  CollaborationService, CreateSketchRequestSchema, SnapshotResponseSchema
} from '../src/elephant/collab/v1/service_pb'
import { DocumentSchema } from '../src/newsdoc/newsdoc_pb'
import { Documents } from '../src/repository/service_pb'
import { ErrorMetaSchema } from '../src/elephantine/rpc/errormeta_pb'

const PKG = resolve(__dirname, '..')

interface Manifest {
  exports: Record<string, { types: string, default: string } | string>
}

const manifest = JSON.parse(readFileSync(resolve(PKG, 'package.json'), 'utf8')) as Manifest

const modules = Object.entries(manifest.exports).flatMap(([subpath, target]) => (
  typeof target === 'string'
    ? []
    : [[subpath, target.default.replace(/^\.\/dist\//, '../src/').replace(/\.js$/, '')] as const]
))

function servicesOf(module: Record<string, unknown>): DescService[] {
  return Object.values(module).filter((value): value is DescService => (
    typeof value === 'object' && value !== null && (value as DescService).kind === 'service'
  ))
}

describe('exports', () => {
  it('names one subpath per committed proto, and nothing else', () => {
    expect(manifest.exports).toEqual(exportsFor(resolve(PKG, 'proto')))
  })

  it.each([
    ['repository/service.proto', 'repository'],
    ['newsdoc/newsdoc.proto', 'newsdoc'],
    ['elephant/collab/v1/service.proto', 'collab'],
    ['elephant/collab/v2/service.proto', 'collab/v2'],
    ['elephantine/rpc/errormeta.proto', 'errormeta']
  ])('exports %s as ./%s', (proto, subpath) => {
    expect(subpathOf(proto)).toBe(subpath)
  })

  it('keeps v1 on a versioned service whose name a flat proto already has', () => {
    expect(subpathOf('elephant/user/v1/service.proto', { keepV1: true })).toBe('user/v1')
    expect(Object.keys(manifest.exports)).toEqual(expect.arrayContaining(['./user', './user/v1']))
  })

  it.each(modules)('%s gives createClient a client per service it declares', async (_, path) => {
    const module = await import(/* @vite-ignore */ path) as Record<string, unknown>
    const transport = createRouterTransport(() => undefined)

    for (const service of servicesOf(module)) {
      const client = createClient(service, transport) as Record<string, unknown>
      for (const method of service.methods) {
        expect(typeof client[method.localName]).toBe('function')
      }
    }
  })

  it('declares the services chrome calls', () => {
    expect(CollaborationService.typeName).toBe('elephant.collab.v1.CollaborationService')
    expect(Documents.typeName).toBe('elephant.repository.Documents')
    expect(ErrorMetaSchema.typeName).toBe('elephantine.rpc.ErrorMeta')
  })

  it('calls a collab method over a Connect transport', async () => {
    const transport = createRouterTransport(({ rpc }) => {
      rpc(CollaborationService.method.snapshot, (req) => (
        create(SnapshotResponseSchema, { version: BigInt(req.docId.length) })
      ))
    })

    const res = await createClient(CollaborationService, transport).snapshot({ docId: 'abc' })

    expect(res.version).toBe(3n)
  })

  it('embeds the newsdoc Document the newsdoc subpath exports, not a copy', () => {
    expect(CreateSketchRequestSchema.field.document.message).toBe(DocumentSchema)
  })
})
