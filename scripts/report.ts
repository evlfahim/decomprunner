import { readFileSync } from 'node:fs'
import { buildReport, formatReport } from '../src/core/report'

const files = process.argv.slice(2)
const targets = files.length > 0 ? files : ['fixtures/overworld.json', 'fixtures/rough-port.json']
for (const f of targets) {
  const raw = JSON.parse(readFileSync(f, 'utf8'))
  console.log(formatReport(buildReport(raw)))
  console.log('')
}
