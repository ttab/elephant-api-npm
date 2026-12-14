# @ttab/elephant-api

Connect-ES messages and service descriptors for every service in
[`elephant-api`](https://github.com/ttab/elephant-api), generated with `protoc-gen-es`. Every
elephant service speaks Connect, so one client library covers them all, including the collab
service, whose bidirectional `Collaborate` stream no Twirp generator can express.

Up to 0.24.3 the package held protobuf-ts clients that called the services over Twirp; from
0.25.0 it is Connect-ES only (see [Migrating from protobuf-ts](#migrating-from-protobuf-ts)).

## Install

Published to GitHub Packages, not npmjs, so the `@ttab` scope needs mapping. GitHub
Packages requires a token even for public packages, so an install without one fails
with a 401. In `.npmrc`:

```
@ttab:registry=https://npm.pkg.github.com/
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

```sh
npm install @ttab/elephant-api @connectrpc/connect
```

The package is ESM only and depends on `@bufbuild/protobuf`. It has no dependency on
`@connectrpc/connect`; bring the version and transport you call with.

## Entry points

One subpath per proto file. A `service.proto` is named by its directory, any other file by its
own name; a `v1` directory is dropped from the name and a later version kept, so `./collab`
stays `elephant.collab.v1` and a v2 would arrive as `./collab/v2`. A versioned service whose
name a proto outside a version directory already has keeps its `v1`: the flat `user` package is
`./user` and `elephant.user.v1` is `./user/v1`.

| Import | Proto | Services |
| --- | --- | --- |
| `@ttab/elephant-api/repository` | `repository/service.proto` | `Documents`, `Schemas`, `Workflows`, `Metrics` |
| `@ttab/elephant-api/repositorysocket` | `repositorysocket/service.proto` | messages only |
| `@ttab/elephant-api/index` | `index/service.proto` | `SearchV1`, `Management` |
| `@ttab/elephant-api/replicant` | `replicant/service.proto` | `Replication` |
| `@ttab/elephant-api/spell` | `spell/service.proto` | `Check`, `Dictionaries`, `Rules` |
| `@ttab/elephant-api/user` | `user/service.proto` | `Settings`, `Messages`, `Configuration`, `Comments` |
| `@ttab/elephant-api/collab` | `elephant/collab/v1/service.proto` | `CollaborationService` |
| `@ttab/elephant-api/stream` | `elephant/stream/v1/service.proto` | `ControlService`: elephant-stream's events |
| `@ttab/elephant-api/playback` | `elephant/stream/v1/playback.proto` | `PlaybackService` |
| `@ttab/elephant-api/clips` | `elephant/stream/v1/clips.proto` | `ClipService` |
| `@ttab/elephant-api/audio` | `elephant/stream/v1/audio.proto` | `AudioService` |
| `@ttab/elephant-api/transcripts` | `elephant/stream/v1/transcripts.proto` | `TranscriptService` |
| `@ttab/elephant-api/uploads` | `elephant/stream/v1/uploads.proto` | `UploadService` |
| `@ttab/elephant-api/photos` | `elephant/stream/v1/photos.proto` | `PhotoService` |
| `@ttab/elephant-api/user/v1` | `elephant/user/v1/service.proto` | `NotificationsService` |
| `@ttab/elephant-api/delegate` | `elephant/delegate/v1/service.proto` | `DelegateService`: elephant-delegate's tokens |
| `@ttab/elephant-api/environment`, `/config_source` | `elephant/environment/v1/` | `EnvironmentsService`, `EnvironmentAdminService`, `ConfigSourceService` |
| `@ttab/elephant-api/tables` | `elephant/tables/v1/service.proto` | `DatabasesService`, `SchemaService`, `DataService`, `SnapshotsService`, `ImportsService`, `EventsService`, `AdminService` |
| `@ttab/elephant-api/newsdoc` | `newsdoc/newsdoc.proto` | messages only |
| `@ttab/elephant-api/errormeta` | elephantine's `rpc/errormeta.proto` | messages only |

Each exports the message schemas (`DocumentSchema`), the message types (`Document`, and
`DocumentJson` for the JSON form) and the service descriptors, which is what
`createClient` takes:

```ts
import { createClient } from '@connectrpc/connect'
import { createConnectTransport } from '@connectrpc/connect-web'
import { Documents } from '@ttab/elephant-api/repository'

const transport = createConnectTransport({ baseUrl: 'https://repository.api.example' })
const repository = createClient(Documents, transport)
const { document } = await repository.get({ uuid })
```

`errormeta` is the Connect error detail elephant services attach to a rejection, carrying
`error_code` and similar metadata. Read it from the error with
`err.findDetails(ErrorMetaSchema)`; it is never in headers or trailers.

Every message that embeds a NewsDoc document embeds the one `./newsdoc` exports, so there is
one `DocumentSchema` in a bundle. `@ttab/elephant-tt-api` imports it from here rather than
generating its own.

## Migrating from protobuf-ts

| protobuf-ts (≤ 0.24.3) | Connect-ES |
| --- | --- |
| `new DocumentsClient(new TwirpFetchTransport({ baseUrl: '…/twirp' }))` | `createClient(Documents, createConnectTransport({ baseUrl: '…' }))` |
| `client.get(req, { meta: { authorization } })` returns `{ response }` | `client.get(req, { headers: { authorization } })` returns the response |
| `Block.create({ type })` | `create(BlockSchema, { type })`, or a plain literal where an init shape is taken |
| `Block.clone(b)`, `Block.equals(a, b)` | `clone(BlockSchema, b)`, `equals(BlockSchema, a, b)` |
| `Block.toJson(b)`, `Block.fromJson(j)` | `toJson(BlockSchema, b)`, `fromJson(BlockSchema, j)` |
| `{ oneofKind: 'term', term: … }` | `{ case: 'term', value: … }` |
| `RpcError`, `err.code === 'not_found'` | `ConnectError`, `err.code === Code.NotFound` |

A message is a plain object with a `$typeName`, so `{ ...block, title }` is still a `Block`,
but an object literal is not one until `create` has filled it in. Request methods take the
init shape, so a request can be written as nested literals without any `create`.

## Versions

The package is versioned by its releases, like every package here (`RELEASING.md`), and
`protoTag` in `package.json` names the `elephant-api` tag the committed code was generated
from. 0.24.3 was the last protobuf-ts release; the Connect-ES package starts at 0.25.0,
generated from `v0.28.3`.

**A bump that changes the collab proto must match the elephant-api version the deployed
collab service pins** (`github.com/ttab/elephant-api` in
[`elephant-collab`](https://github.com/ttab/elephant-collab)'s `go.mod` at its deployed tag).
`@ttab/elephant-collab` drives the service through `./collab`, and a client ahead of or behind
the service sends fields it ignores or misses ones it needs. That pin is why the collab client
used to vendor its own copy of the proto.

`errormeta.proto` comes from elephantine, which elephant-api does not require, so its version
is pinned in `scripts/update.sh` (`elephantine_version`), at the version the collab service
pins. Move it with the service.

## Regenerating

```sh
pnpm -F @ttab/elephant-api run update           # latest elephant-api tag
pnpm -F @ttab/elephant-api run update v0.29.3   # an explicit tag
pnpm -F @ttab/elephant-api build
pnpm change                                     # record the release
```

`update` clones elephant-api at the tag, replaces `proto/` with every `.proto` in it plus
elephantine's `rpc/errormeta.proto` from the Go module cache (downloaded into it if missing),
derives the `exports` map from `proto/` (`scripts/exports.mjs`), records the tag as
`protoTag` and runs `generate`. It does nothing when `protoTag` is already the tag. The
release intent then decides the version: a change to what the package exports is breaking.

`generate` runs `buf generate` with `protoc-gen-es` from this package's `node_modules`. Both are
pinned exactly in `package.json` (`@bufbuild/buf` 1.72.0, `@bufbuild/protoc-gen-es` 2.15.0),
because the generator's version is written into every file it emits. Nothing is installed
globally. `src/` is entirely generated and is replaced whole; never hand-edit it.

`__tests__/codegen.test.ts` regenerates `src/` from the committed `proto/` and fails on any
byte of difference, and `__tests__/exports.test.ts` fails when the `exports` map and `proto/`
disagree.
