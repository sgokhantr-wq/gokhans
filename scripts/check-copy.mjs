/**
 * Reads everything this repository publishes and fails if something private slipped in.
 *
 * Names to keep out (employer, customers, vendors, staff) belong in names.local, one regular expression per line.
 * Git ignores that file, so the list itself is never published. The build servers don't have it: there, only the
 * general rules below run.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

const RULES = [
  { find: /\$\s?\d/g, why: 'an amount of money' },
  { find: /(?<![-\w.#])[3-5]\d{4}(?![-\w])/g, why: 'looks like a job or invoice number' },
  { find: /\b(nemotron|gpt-?\d|minimax|gemma)\b/gi, why: 'the name of an AI model' },
]

const LIST = 'names.local'
if (existsSync(LIST)) {
  for (const line of readFileSync(LIST, 'utf8').split(/\r?\n/)) {
    const [, find, flags] = line.match(/^\/(.+)\/([a-z]*)$/) ?? []
    if (find) RULES.push({ find: new RegExp(find, `${flags.replace('g', '')}g`), why: `a private name (${LIST})` })
  }
} else {
  console.log(`No ${LIST} here, so private names were not checked.`)
}

// Every file git would publish, new ones included.
const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' })
  .split('\n')
  .filter((f) => /\.(tsx?|mjs|js|css|html|md|svg|json|yml|txt)$/.test(f) && f !== 'package-lock.json' && f !== 'scripts/check-copy.mjs')
  .filter((f) => existsSync(f))

let found = 0
for (const file of files) {
  readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, i) => {
      for (const { find, why } of RULES) {
        for (const [text] of line.matchAll(find)) {
          console.error(`${file}:${i + 1}  "${text}": ${why}`)
          found++
        }
      }
    })
}
if (found) process.exit(1)
console.log(`${files.length} files read. Nothing private in them.`)
