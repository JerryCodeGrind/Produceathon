import {
  AudioWaveform,
  CircleDot,
  Dices,
  Drum,
  EighthNotes,
  FlaskConical,
  Flame,
  Guitar,
  Headphones,
  Heart,
  MapPinned,
  MicVocal,
  Moon,
  Quote,
  Shuffle,
  Sprout,
  Star,
  Trees,
  Trophy,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { CRAFT, GENRES, TRACKS, type Prize } from '../data/prizes'
import './Prizes.css'

const ICONS: Record<string, LucideIcon> = {
  AudioWaveform,
  CircleDot,
  Dices,
  Drum,
  EighthNotes,
  FlaskConical,
  Flame,
  Guitar,
  Headphones,
  Heart,
  MapPinned,
  MicVocal,
  Moon,
  Quote,
  Shuffle,
  Sprout,
  Star,
  Trees,
  Trophy,
  Users,
  Zap,
}

function List({ items, detail }: { items: Prize[]; detail?: boolean }) {
  return (
    <ul className={`awards reveal ${detail ? '' : 'awards--short'}`}>
      {items.map((p) => {
        const I = ICONS[p.icon] ?? Star
        return (
          <li key={p.name}>
            <I className="awards__icon" size={20} strokeWidth={1.8} aria-hidden />
            <span>
              {p.name}
              {detail && <span className="quiet"> · {p.desc}</span>}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/** Six big prizes, then the smaller ones, all as plain lists. */
export default function Prizes({ flip }: { flip?: boolean }) {
  return (
    <section id="prizes" className={`section stage ${flip ? 'stage--flip' : ''}`} data-station="awards">
      <div className="wrap">
        <div className="stage__col">
          <span className="eyebrow reveal">04 · Prizes</span>
          <h2 className="section-title reveal">
            Ways to <em>win.</em>
          </h2>
          <div className="stage__art" aria-hidden />
          <p className="lede reveal">Every song is eligible for every prize.</p>

          <h3 className="subhead reveal">The big six</h3>
          <List items={TRACKS} detail />

          <h3 className="subhead reveal">
            Craft prizes <span className="quiet">· for one great part</span>
          </h3>
          <List items={CRAFT} />

          <h3 className="subhead reveal">
            Genre prizes <span className="quiet">· one for each</span>
          </h3>
          <List items={GENRES} />
          <p className="stage__hint">Hover a record to lift it · click to spin it</p>
        </div>
      </div>
    </section>
  )
}
