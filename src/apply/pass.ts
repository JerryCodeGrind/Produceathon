import { EVENT } from '../data/event'

export type PassData = {
  name: string
  role: string
  genre: string
  daw: string
  level: number // 0..4
  color: string
}

export const ROLES = ['Producer', 'Vocalist', 'Rapper', 'Songwriter', 'Instrumentalist', 'DJ', 'Engineer', 'Just vibing']
export const DAWS = ['Ableton Live', 'FL Studio', 'Logic Pro', 'GarageBand', 'BandLab', 'Pro Tools', 'Reaper', 'Voice memos + vibes']
export const LEVELS = ['Never opened a DAW', 'Made a loop or two', 'Finished a few songs', 'Releasing music', 'Grammy-adjacent']
export const PASS_COLORS = ['#FF5A1F', '#141414', '#F3F1EC', '#8C8F95', '#C9A47E']

export const PASS_W = 1024
export const PASS_H = 1440

const INK = '#141414'
const CREAM = '#F3F1EC'
const ACCENT = '#FF5A1F'

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

function fitText(ctx: CanvasRenderingContext2D, text: string, max: number, start: number, weight = 600, family = '"Geist Variable", sans-serif') {
  let size = start
  do {
    ctx.font = `${weight} ${size}px ${family}`
    size -= 4
  } while (ctx.measureText(text).width > max && size > 40)
  return size + 4
}

const isLight = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return r * 0.299 + g * 0.587 + b * 0.114 > 150
}

/** Colours derived from the pass colour so every swatch stays legible. */
function tones(color: string) {
  const dark = color.toUpperCase() === INK
  return {
    fg: isLight(color) ? INK : CREAM,
    faint: isLight(color) ? 'rgba(20,20,20,0.16)' : 'rgba(243,241,236,0.18)',
    deep: dark ? '#262627' : INK,
    pop: color.toUpperCase() === ACCENT ? CREAM : ACCENT,
    onDeep: dark ? CREAM : color,
    back: dark ? ACCENT : color,
  }
}

/** Front of the producer pass. */
export function drawPassFront(ctx: CanvasRenderingContext2D, d: PassData) {
  const W = PASS_W
  const H = PASS_H
  const name = d.name.trim() || 'Your Name'
  const h = hash(name + d.role)
  const passNo = String((h % 9000) + 100).padStart(4, '0')
  const t = tones(d.color)

  // base
  ctx.fillStyle = d.color
  ctx.fillRect(0, 0, W, H)

  // a record peeking in from the right edge
  ctx.save()
  ctx.translate(W - 110, 500)
  ctx.fillStyle = t.deep
  ctx.beginPath()
  ctx.arc(0, 0, 330, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.06)'
  ctx.lineWidth = 2
  for (let r = 120; r < 325; r += 12) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.fillStyle = t.pop
  ctx.beginPath()
  ctx.arc(0, 0, 100, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = d.color
  ctx.beginPath()
  ctx.arc(0, 0, 12, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // header band with the clip slot
  ctx.fillStyle = t.deep
  ctx.fillRect(0, 0, W, 190)
  ctx.fillStyle = CREAM
  ctx.font = '600 84px "Geist Variable", sans-serif'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText('produceathon', 64, 132)
  ctx.fillStyle = ACCENT
  ctx.beginPath()
  ctx.arc(64 + ctx.measureText('produceathon').width + 20, 120, 12, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(243,241,236,0.6)'
  ctx.font = '500 28px "Geist Mono Variable", monospace'
  ctx.textAlign = 'right'
  ctx.fillText(`${EVENT.edition} · ${EVENT.city.toUpperCase()}`, W - 64, 124)
  ctx.textAlign = 'left'
  ctx.fillStyle = d.color
  roundRect(ctx, W / 2 - 90, 34, 180, 30, 15)
  ctx.fill()

  // label
  ctx.fillStyle = t.fg
  ctx.font = '500 32px "Geist Mono Variable", monospace'
  ctx.fillText('PRODUCER PASS', 64, 292)
  ctx.globalAlpha = 0.6
  ctx.fillText(`Nº ${passNo}`, 64, 338)
  ctx.globalAlpha = 1

  // name, knocked out of the record with a stroke in the pass colour
  ctx.fillStyle = t.fg
  const words = name.split(' ')
  const lines = words.length > 1 && name.length > 11 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [name]
  let y = 700
  lines.forEach((line) => {
    const size = fitText(ctx, line, W - 128, lines.length > 1 ? 170 : 200)
    ctx.font = `600 ${size}px "Geist Variable", sans-serif`
    ctx.lineWidth = 18
    ctx.strokeStyle = d.color
    ctx.lineJoin = 'round'
    ctx.strokeText(line, 64, y)
    ctx.fillText(line, 64, y)
    y += size * 0.92
  })

  // role chip
  const role = d.role.toUpperCase()
  ctx.font = '500 40px "Geist Mono Variable", monospace'
  const rw = ctx.measureText(role).width + 64
  ctx.fillStyle = t.deep
  roundRect(ctx, 64, y - 20, rw, 76, 38)
  ctx.fill()
  ctx.fillStyle = t.onDeep
  ctx.fillText(role, 96, y + 32)

  // fields
  const fy = Math.max(y + 130, 1010)
  const field = (label: string, value: string, x: number, w: number) => {
    ctx.fillStyle = t.fg
    ctx.globalAlpha = 0.6
    ctx.font = '500 26px "Geist Mono Variable", monospace'
    ctx.fillText(label, x, fy)
    ctx.globalAlpha = 1
    const size = fitText(ctx, value, w, 52)
    ctx.font = `600 ${size}px "Geist Variable", sans-serif`
    ctx.fillText(value, x, fy + 58)
  }
  field('GENRE', d.genre.trim() || 'Undefined', 64, 420)
  field('DAW', d.daw, 540, 420)

  // level meter
  ctx.fillStyle = t.fg
  ctx.globalAlpha = 0.6
  ctx.font = '500 26px "Geist Mono Variable", monospace'
  ctx.fillText(`LEVEL · ${LEVELS[d.level].toUpperCase()}`, 64, fy + 140)
  ctx.globalAlpha = 1
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i < (d.level + 1) * 2 ? t.fg : t.faint
    roundRect(ctx, 64 + i * 88, fy + 162, 76, 26, 6)
    ctx.fill()
  }

  // waveform "barcode"
  const by = H - 120
  ctx.fillStyle = t.fg
  let s = h
  for (let i = 0; i < 64; i++) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0
    const amp = 8 + ((s >>> 16) % 50)
    ctx.fillRect(64 + i * 10, by - amp, 5, amp * 2)
  }
  ctx.font = '500 28px "Geist Mono Variable", monospace'
  ctx.textAlign = 'right'
  ctx.fillText('ALL ACCESS · 24H', W - 64, by + 10)
  ctx.textAlign = 'left'
}

/** Back of the pass. */
export function drawPassBack(ctx: CanvasRenderingContext2D, d: PassData) {
  const W = PASS_W
  const H = PASS_H
  const t = tones(d.color)
  ctx.fillStyle = t.deep
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = t.back
  ctx.font = '600 150px "Geist Variable", sans-serif'
  ;['Make', 'some', 'noise.'].forEach((w, i) => ctx.fillText(w, 64, 360 + i * 150))
  ctx.fillStyle = CREAM
  ctx.font = '500 32px "Geist Mono Variable", monospace'
  const rules = ['01  Headphones on.', '02  Make something new.', '03  Help each other out.', '04  You own what you make.', '05  Have fun. Seriously.']
  rules.forEach((r, i) => ctx.fillText(r, 64, 860 + i * 62))
  ctx.fillStyle = 'rgba(243,241,236,0.6)'
  ctx.font = '500 28px "Geist Mono Variable", monospace'
  ctx.fillText(EVENT.dateLabel.toUpperCase(), 64, H - 90)
}

/** The ribbon: repeating wordmark. */
export function drawRibbon(ctx: CanvasRenderingContext2D, w: number, h: number, color: string) {
  ctx.fillStyle = tones(color).deep
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = tones(color).back
  ctx.font = '600 60px "Geist Variable", sans-serif'
  ctx.textBaseline = 'middle'
  ctx.fillText('produceathon  ·', 24, h / 2 + 4)
}
