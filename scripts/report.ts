import { readFileSync } from 'node:fs'
import { buildReport, formatReport } from '../src/core/report'

const files = process.argv.slice(2)
const targets = files.length > 0 ? files : ['fixtures/overworld.json', 'fixtures/rough-port.json']

let failed = false
for (const f of targets) {
  let raw: unknown
  try {
    raw = JSON.parse(readFileSync(f, 'utf8'))
  } catch (err) {
    failed = true
    const msg = err instanceof Error ? err.message : String(err)
    console.error(`Error: cannot load "${f}": ${msg}`)
    continue
  }
  try {
    console.log(formatReport(buildReport(raw)))
    console.log('')
  } catch (err) {
    failed = true
    const msg = err instanceof Error ? err.message : String(err)
    console.error(`Error: invalid map in "${f}": ${msg}`)
  }
}
process.exit(failed ? 1 : 0)
