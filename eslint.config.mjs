import elephant from '../../eslint.config.base.mjs'

export default [
  ...elephant,
  // protoc-gen-es output, and .codegen.* where the scripts stage while they run.
  { ignores: ['src/**', '.codegen.*/**'] },
  {
    files: ['__tests__/**'],
    settings: { jest: { version: 29 } }
  }
]
