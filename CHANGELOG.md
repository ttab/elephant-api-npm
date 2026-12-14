# @ttab/elephant-api

## 0.25.0

### Minor Changes

- Connect-ES replaces protobuf-ts: every elephant-api service, generated with protoc-gen-es
  from elephant-api v0.28.3, including the collab service and elephantine's `ErrorMeta` error
  detail, one subpath each (`@ttab/elephant-api/repository` and so on). Each exports the
  message schemas and service descriptors that `createClient` from `@connectrpc/connect`
  takes; the Twirp clients are gone. Messages are protobuf-es messages: built with
  `create(BlockSchema, …)` rather than `Block.create(…)`, oneofs are `{ case, value }`, and a
  failed call throws a `ConnectError`. The README maps each protobuf-ts idiom to its
  replacement. The package is ESM only.

- `./collab` carries the lifecycle watch messages: `CollaborateRequest` gains `watch` and
  `unwatch`, `CollaborateResponse` gains `lifecycle` and `watching`, with the new `Watch`,
  `Unwatch`, `Watching`, `LifecycleEvent` and `LifecycleEventKind` and the events they carry. The
  regeneration also brings what elephant-api added since v0.28.3: `Documents.ListDocuments` in
  `./repository`, the `Comments` service in `./user`, and `LEVEL_ENTITY`, `Suggestion.uuid` and
  `Suggestion.type` and `TextRequest.accepted` in `./spell`. Every change is an addition.

- Generated from elephant-api v0.34.2. Adds elephant-stream's API, which elephant-api now declares: `./stream` (`ControlService`, with `SetEventTitle`, `SetEventACL` and the redaction calls, and `Event.title`, `acl`, `planning_access` and `redacted`), `./playback`, `./clips`, `./audio`, `./transcripts`, `./uploads` and `./photos`, the same subpaths `@ttab/elephant-stream` exported, which is removed. Also adds `./delegate`, which replaces `@ttab/elephant-delegate`, `./environment`, `./config_source`, `./tables` and `./user/v1` (`NotificationsService` and `InboxService`). A versioned service whose name a flat proto already has keeps its `v1`, so `./user` is still the flat `user` package. Breaking: the flat `./user` `Messages` loses the inbox calls (`PushInboxMessage`, `PollInboxMessages`, `ListInboxMessages`, `UpdateInboxMessage`, `DeleteInboxMessage`) and `InboxMessage`; the inbox is `./user/v1`'s `InboxService`.

## 0.24.3

### Patch Changes

- Points repository at the monorepo, where the package is now developed and released, and adds homepage pointing at the public mirror so the published metadata still links to source anyone can read.

- Declares the repository URL in the plain form GitHub can verify. The git+ prefix and .git suffix make GitHub treat the value as a non-GitHub source it cannot verify, which leaves the package page showing an unverified link.

## 0.24.3-beta.2

### Patch Changes

- Declares the repository URL in the plain form GitHub can verify. The git+ prefix and .git suffix make GitHub treat the value as a non-GitHub source it cannot verify, which leaves the package page showing an unverified link.

- Points repository at the monorepo, where the package is now developed and released, and adds homepage pointing at the public mirror so the published metadata still links to source anyone can read.
