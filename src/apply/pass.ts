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
export const PASS_COLORS = ['#FF5B3A', '#FFD23F', '#3EE0B5', '#6CC6FF', '#FF8AD8', '#B8F23A', '#7B5CFF']

export const PASS_W = 1024
export const PASS_H = 1440

const INK = '#17122B'
const CREAM = '#FFF4E6'

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

function fitText(ctx: CanvasRenderingContext2D, text: string, max: number, start: number, weight = 800, family = '"Bricolage Grotesque Variable", sans-serif') {
  let size = start
  do {
    ctx.font = `${weight} ${size}px ${family}`
    size -= 4
  } while (ctx.measureText(text).width > max && size > 40)
  return size + 4
}

const darkText = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return r * 0.299 + g * 0.587 + b * 0.114 > 150
}

/** Front of the producer pass. */
export function drawPassFront(ctx: CanvasRenderingContext2D, d: PassData) {
  const W = PASS_W
  const H = PASS_H
  const name = d.name.trim() || 'Your Name'
  const h = hash(name + d.role)
  const passNo = String((h % 9000) + 100).padStart(4, '0')
  const fg = darkText(d.color) ? INK : CREAM

  // base
  ctx.fillStyle = d.color
  ctx.fillRect(0, 0, W, H)

  // big vinyl in the corner
  ctx.save()
  ctx.translate(W - 120, 470)
  ctx.fillStyle = INK
  ctx.beginPath()
  ctx.arc(0, 0, 330, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'
  ctx.lineWidth = 3
  for (let r = 120; r < 325; r += 14) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.fillStyle = CREAM
  ctx.beginPath()
  ctx.arc(0, 0, 100, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = d.color
  ctx.beginPath()
  ctx.arc(0, 0, 14, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // header band
  ctx.fillStyle = INK
  ctx.fillRect(0, 0, W, 190)
  ctx.fillStyle = CREAM
  ctx.font = '800 92px "Bricolage Grotesque Variable", sans-serif'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText('produceathon', 64, 128)
  ctx.font = '600 30px "JetBrains Mono Variable", monospace'
  ctx.textAlign = 'right'
  ctx.fillText(`${EVENT.edition} · ${EVENT.city.toUpperCase()}`, W - 64, 120)
  ctx.textAlign = 'left'
  // clip slot
  ctx.fillStyle = d.color
  roundRect(ctx, W / 2 - 90, 34, 180, 34, 17)
  ctx.fill()

  // label
  ctx.fillStyle = fg
  ctx.font = '700 34px "JetBrains Mono Variable", monospace'
  ctx.fillText('PRODUCER PASS', 64, 290)
  ctx.fillText(`Nº ${passNo}`, 64, 336)

  // name
  ctx.fillStyle = INK
  const words = name.split(' ')
  const lines = words.length > 1 && name.length > 11 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [name]
  let y = 700
  lines.forEach((line) => {
    const size = fitText(ctx, line, W - 128, lines.length > 1 ? 170 : 200)
    ctx.font = `800 ${size}px "Bricolage Grotesque Variable", sans-serif`
    ctx.lineWidth = 16
    ctx.strokeStyle = CREAM
    ctx.lineJoin = 'round'
    ctx.strokeText(line, 64, y)
    ctx.fillText(line, 64, y)
    y += size * 0.92
  })

  // role chip
  const role = d.role.toUpperCase()
  ctx.font = '800 46px "JetBrains Mono Variable", monospace'
  const rw = ctx.measureText(role).width + 64
  ctx.fillStyle = INK
  roundRect(ctx, 64, y - 20, rw, 84, 42)
  ctx.fill()
  ctx.fillStyle = d.color
  ctx.fillText(role, 96, y + 38)

  // fields
  const fy = Math.max(y + 130, 1010)
  const field = (label: string, value: string, x: number, w: number) => {
    ctx.fillStyle = fg
    ctx.font = '600 26px "JetBrains Mono Variable", monospace'
    ctx.fillText(label, x, fy)
    ctx.fillStyle = INK
    const size = fitText(ctx, value, w, 52, 700)
    ctx.font = `700 ${size}px "Bricolage Grotesque Variable", sans-serif`
    ctx.fillText(value, x, fy + 58)
  }
  field('GENRE', d.genre.trim() || 'Undefined', 64, 420)
  field('DAW', d.daw, 540, 420)

  // level meter
  ctx.fillStyle = fg
  ctx.font = '600 26px "JetBrains Mono Variable", monospace'
  ctx.fillText(`LEVEL · ${LEVELS[d.level].toUpperCase()}`, 64, fy + 140)
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i < (d.level + 1) * 2 ? INK : 'rgba(23,18,43,0.18)'
    roundRect(ctx, 64 + i * 88, fy + 162, 76, 30, 8)
    ctx.fill()
  }

  // waveform "barcode"
  const by = H - 120
  ctx.fillStyle = INK
  let s = h
  for (let i = 0; i < 64; i++) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0
    const amp = 8 + ((s >>> 16) % 50)
    ctx.fillRect(64 + i * 10, by - amp, 6, amp * 2)
  }
  ctx.font = '700 30px "JetBrains Mono Variable", monospace'
  ctx.textAlign = 'right'
  ctx.fillText('ALL ACCESS · 24H', W - 64, by + 12)
  ctx.textAlign = 'left'
}

/** Back of the pass. */
export function drawPassBack(ctx: CanvasRenderingContext2D, d: PassData) {
  const W = PASS_W
  const H = PASS_H
  ctx.fillStyle = INK
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = d.color
  ctx.font = '800 150px "Bricolage Grotesque Variable", sans-serif'
  ;['MAKE', 'SOME', 'NOISE'].forEach((w, i) => ctx.fillText(w, 64, 360 + i * 150))
  ctx.fillStyle = CREAM
  ctx.font = '600 34px "JetBrains Mono Variable", monospace'
  const rules = ['1. Headphones on.', '2. Make something new.', '3. Help each other out.', '4. You own what you make.', '5. Have fun. Seriously.']
  rules.forEach((r, i) => ctx.fillText(r, 64, 860 + i * 62))
  ctx.fillStyle = d.color
  ctx.font = '700 30px "JetBrains Mono Variable", monospace'
  ctx.fillText(EVENT.dateLabel.toUpperCase(), 64, H - 90)
}

/** The ribbon: repeating wordmark. */
export function drawRibbon(ctx: CanvasRenderingContext2D, w: number, h: number, color: string) {
  ctx.fillStyle = INK
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = color
  ctx.font = '800 64px "Bricolage Grotesque Variable", sans-serif'
  ctx.textBaseline = 'middle'
  ctx.fillText('PRODUCEATHON ✦', 20, h / 2 + 4)
}
