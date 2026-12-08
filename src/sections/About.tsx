import { SIDE_A } from '../data/about'
import './About.css'

/** "What is it", told as the back of a record: one statement, then the tracklist. */
export default function About() {
  return (
    <section id="about" className="about section stage" data-station="waves">
      <div className="wrap">
        <div className="stage__col">
          <span className="eyebrow reveal">01 · The idea</span>
          <h2 className="section-title reveal">
            Like a hackathon, but you ship a <em>song.</em>
          </h2>
          <p className="section-lede reveal">
            Producers, singers, rappers, songwriters and the musically curious, in one room for 24 hours. Show up with
            nothing, leave with a finished track or a gloriously weird snippet.
          </p>

          <ol className="about__tracks glass reveal">
            <li className="about__side mono" aria-hidden>
              <span>Side A</span>
              <span>{SIDE_A.length} tracks</span>
            </li>
            {SIDE_A.map((t, i) => (
              <li key={t.title} className="about__track">
                <span className="about__num mono">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <h3>{t.title}</h3>
                  <p>{t.lede}</p>
                </div>
                <span className="about__len mono">{t.length}</span>
              </li>
            ))}
          </ol>
          <p className="stage__hint mono reveal">Move over the sound field · click to make a wave</p>
        </div>
      </div>
    </section>
  )
}
