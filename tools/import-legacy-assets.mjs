#!/usr/bin/env node
// One-time import of the media that was not carried over in the first recovery:
// the other 46 arena photos, ~1,100 player portraits and three soundtrack songs.
// They are copied byte for byte from the original ChatGPT-hosted build. Existing
// files are never overwritten. Each download is type-checked before it is kept.
//
// Usage: node tools/import-legacy-assets.mjs [--from https://cbb-live.sparklingcroft128.chatgpt.site]
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const game = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'game')
const i = process.argv.indexOf('--from')
const from = (i > 0 ? process.argv[i + 1] : 'https://cbb-live.sparklingcroft128.chatgpt.site').replace(/\/$/, '')

const want = []
for (let n = 0; n < 50; n++) want.push('img/arenas/' + n + '.webp')
for (const t of ['afterhours', 'pressure', 'blacktop', 'northend', '2111', '3022', '438']) want.push('audio/' + t + '.mp3')
const rosters = JSON.parse(fs.readFileSync(path.join(game, 'rosters.json'), 'utf8'))
for (const team of rosters) for (const p of team.list) if (p.photo) want.push('img/players/' + p.photo + '.webp')

const magic = (buf, file) => file.endsWith('.webp') ? buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP'
  : file.endsWith('.mp3') ? buf.subarray(0, 3).toString() === 'ID3' || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) : false

const todo = [...new Set(want)].filter(f => !fs.existsSync(path.join(game, f)))
let got = 0, absent = 0, bad = 0
const queue = todo.slice()
async function worker() {
  while (queue.length) {
    const f = queue.shift()
    try {
      const r = await fetch(from + '/' + f)
      if (r.status === 404) { absent++; continue }
      if (!r.ok) throw Error('HTTP ' + r.status)
      const buf = Buffer.from(await r.arrayBuffer())
      if (!magic(buf, f)) { bad++; console.warn('not a valid file, skipped: ' + f); continue }
      fs.mkdirSync(path.dirname(path.join(game, f)), {recursive: true})
      fs.writeFileSync(path.join(game, f), buf)
      got++
    } catch (e) { bad++; console.warn(f + ': ' + e.message) }
  }
}
await Promise.all(Array.from({length: 6}, worker))
console.log(`import-legacy-assets: ${todo.length} wanted, ${got} imported, ${absent} not on the old site, ${bad} failed`)
if (todo.length && !got && bad) process.exit(1)
