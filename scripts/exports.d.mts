export interface ExportTarget {
  types: string
  default: string
}

export function subpathOf(proto: string, options?: { keepV1?: boolean }): string
export function exportsFor(protoDir: string): Record<string, ExportTarget | string>
