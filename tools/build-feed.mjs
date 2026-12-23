#!/usr/bin/env node
// CBB LIVE 27 data bridge.
// Reads CBBQuant's published data (data.json + players.json) and rewrites
//   game/feed.js       team efficiency, TAR and per-player advanced stats for the 2026-27 teams
//   game/rosters.json  current-season box-score lines and pTAR for players CBBQuant tracks
// The game keeps working from the last good files if anything here fails: every
// check runs before a file is replaced, and nothing is written on error.
//
// Usage: node tools/build-feed.mjs [--src https://cbbquant.com | /path/to/cbbquant] [--dry]
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const game = path.join(root, 'game')
const args = process.argv.slice(2)
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null }
const src = opt('--src') || 'https://cbbquant.com'
const dry = args.includes('--dry')

async function load(name) {
  if (/^https?:/.test(src)) {
    const r = await fetch(src.replace(/\/$/, '') + '/' + name, {headers: {'cache-control': 'no-cache'}})
    if (!r.ok) throw Error(name + ': HTTP ' + r.status)
    return r.json()
  }
  return JSON.parse(fs.readFileSync(path.join(src, name), 'utf8'))
}
const fail = msg => { console.error('build-feed: ' + msg + ' (no files changed)'); process.exit(1) }
const r1 = x => x == null || Number.isNaN(+x) ? null : Math.round(x * 10) / 10

// The current feed tells us which CBBQuant team id each game abbreviation maps to.
const feedPath = path.join(game, 'feed.js')
const oldFeedText = fs.readFileSync(feedPath, 'utf8')
const grab = name => JSON.parse(oldFeedText.match(new RegExp('export const ' + name + '=(.*)'))[1])
const oldFeed = grab('feed')
const idOf = Object.fromEntries(Object.entries(oldFeed).map(([abbr, t]) => [abbr, t.id]))

const data = await load('data.json')
const players = await load('players.json')
const asOf = data.asOf || players.asOf || ''
if (!Array.isArray(data.teams) || data.teams.length < 340) fail('data.json has too few teams')
if (!Array.isArray(players.rows) || players.rows.length < 1500) fail('players.json has too few players')

const teamById = new Map(data.teams.map(t => [t.id, t]))
const keys = players.keys
const rows = players.rows.map(r => Object.fromEntries(keys.map((k, i) => [k, r[i]])))
const byEspn = new Map()
const byTeam = new Map()
for (const p of rows) {
  const id = String(p.pid || '').replace(/^espn:/, '')
  if (id) byEspn.set(id, p)
  if (!byTeam.has(p.t)) byTeam.set(p.t, [])
  byTeam.get(p.t).push([id, p])
}

// Rank by TAR (tar0 in data.json), the same order cbbquant.com uses.
const ranked = data.teams.filter(t => typeof t.tar0 === 'number').sort((a, b) => b.tar0 - a.tar0)
const rankOf = new Map(ranked.map((t, i) => [t.id, i + 1]))

const feed = {}
const missing = []
for (const [abbr, id] of Object.entries(idOf)) {
  const t = teamById.get(id)
  if (!t) { missing.push(abbr + '→' + id); feed[abbr] = oldFeed[abbr]; continue }
  const ps = {}
  for (const [pid, p] of byTeam.get(id) || []) {
    if (!pid) continue
    ps[pid] = {usg: r1(p.usg), ortg: r1(p.ortg), tov: r1(p.tov), p3: r1(p.p3), p3a: r1(p.p3a), ft: r1(p.ft),
      orb: r1(p.orb), drb: r1(p.drb), ptar: r1(p.ptar), bpm: r1(p.bpm)}
  }
  feed[abbr] = {id, adjO: t.adjO, adjD: t.adjD, adjT: t.adjT, eFG: t.eFG, tov: t.tov, orb: t.orb, ftr: t.ftr,
    dTOV: t.dTOV, dORB: t.dORB, dFTR: t.dFTR, sos: t.sos, hca: t.hca, opp3P: t.opp3P,
    tar: t.tar0, rank: rankOf.get(id) || null, w: t.w, l: t.l, players: ps}
}
if (missing.length > 5) fail('too many teams missing from data.json: ' + missing.join(', '))
for (const [abbr, t] of Object.entries(feed)) {
  for (const k of ['adjO', 'adjD', 'adjT']) if (!(t[k] > 40 && t[k] < 160)) fail(abbr + ' ' + k + ' out of range: ' + t[k])
}

// Refresh current-season box-score lines. Roster order and lineups are left alone.
// v = [ppg, rpg, apg, stl, blk, 3P%, mpg, gp, 3PA]. players.json reports steals and
// blocks as rates, not per game, so those two stay as they are.
const rostersPath = path.join(game, 'rosters.json')
const rosters = JSON.parse(fs.readFileSync(rostersPath, 'utf8'))
let refreshed = 0, tracked = 0
for (const team of rosters) {
  for (const pl of team.list) {
    const q = pl.photo && byEspn.get(String(pl.photo))
    if (!q) continue
    tracked++
    if (!(q.gp >= (pl.v?.[7] || 0))) continue // never go backwards
    const v = pl.v.slice()
    v[0] = r1(q.ppg); v[1] = r1(q.rpg); v[2] = r1(q.apg); v[5] = r1(q.p3); v[6] = r1(q.mpg); v[7] = q.gp; v[8] = r1(q.p3a)
    if (v.some(x => x != null && Number.isNaN(+x))) continue
    pl.v = v
    if (q.ptar != null) pl.quant = r1(q.ptar)
    refreshed++
  }
}

const league = data.league || grab('league')
const out = '// https://cbbquant.com/data.json and players.json | ' + asOf + '\n' +
  'export const league=' + JSON.stringify(league) + '\n' +
  'export const feed=' + JSON.stringify(feed) + '\n' +
  'export const asOf=' + JSON.stringify(asOf) + '\n'

console.log(`build-feed: ${Object.keys(feed).length} teams (${missing.length} kept from last feed${missing.length ? ': ' + missing.join(', ') : ''}), ` +
  `${refreshed}/${tracked} tracked roster lines refreshed, data as of ${asOf}`)
if (dry) process.exit(0)
fs.writeFileSync(feedPath + '.tmp', out)
fs.renameSync(feedPath + '.tmp', feedPath)
fs.writeFileSync(rostersPath + '.tmp', JSON.stringify(rosters))
fs.renameSync(rostersPath + '.tmp', rostersPath)
fs.writeFileSync(path.join(game, 'data-status.json'), JSON.stringify({asOf, teams: Object.keys(feed).length, refreshed, tracked, built: new Date().toISOString()}, null, 1) + '\n')
