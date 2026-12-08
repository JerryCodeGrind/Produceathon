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

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const I = ICONS[name] ?? Star
  return <I size={size} strokeWidth={1.75} aria-hidden />
}

function SmallList({ title, kicker, items }: { title: string; kicker: string; items: Prize[] }) {
  return (
    <div className="prizes__panel glass reveal">
      <p className="prizes__kicker mono">{kicker}</p>
      <h3 className="prizes__panel-title">{title}</h3>
      <ul className="prizes__small">
        {items.map((p) => (
          <li key={p.name}>
            <span className="prizes__dot">
              <Icon name={p.icon} size={17} />
            </span>
            <span>
              <strong>{p.name}</strong>
              <span>{p.desc}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Six big prize tracks, then smaller prizes for craft and for every genre. */
export default function Prizes() {
  return (
    <section id="prizes" className="prizes section stage" data-station="awards">
      <div className="wrap">
        <div className="stage__col prizes__intro">
          <span className="eyebrow reveal">04 · Prizes</span>
          <h2 className="section-title reveal">
            Ways to <em>win.</em>
          </h2>
          <p className="section-lede reveal">
            Six big tracks, plus smaller prizes for the best parts of a song and for every genre. Every song is eligible
            for everything, so make the thing you want to make.
          </p>
          <p className="stage__hint mono reveal">Hover a frame · click to spin the record</p>
        </div>

        <ol className="prizes__tracks">
          {TRACKS.map((p, i) => (
            <li key={p.name} className="track glass reveal" style={{ ['--delay' as string]: `${(i % 3) * 0.06}s` }}>
              <span className="track__icon">
                <Icon name={p.icon} size={22} />
              </span>
              <h3 className="track__name">{p.name}</h3>
              <p className="track__desc">{p.desc}</p>
              {p.prize && <p className="track__prize mono">{p.prize}</p>}
            </li>
          ))}
        </ol>

        <div className="prizes__more">
          <SmallList kicker="For one great part" title="Craft prizes" items={CRAFT} />
          <SmallList kicker="One for every sound" title="Genre prizes" items={GENRES} />
        </div>
      </div>
    </section>
  )
}
