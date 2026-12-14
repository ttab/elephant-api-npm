const EXPERIMENTAL = /^\(node:\d+\) ExperimentalWarning: /
const TRACE_HINT = /^\(Use `node --trace-warnings \.\.\.` to show where the warning was created\)$/

export function withoutExperimentalWarnings(stderr: string): string {
  const kept: string[] = []
  let afterWarning = false
  for (const line of stderr.split('\n')) {
    if (EXPERIMENTAL.test(line)) {
      afterWarning = true
      continue
    }
    if (afterWarning && TRACE_HINT.test(line)) {
      afterWarning = false
      continue
    }
    afterWarning = false
    kept.push(line)
  }
  return kept.join('\n')
}
