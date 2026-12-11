import { ABOUT } from '../data/about'

export default function About({ flip }: { flip?: boolean }) {
  return (
    <section id="about" className={`section stage ${flip ? 'stage--flip' : ''}`} data-station="waves">
      <div className="wrap">
        <div className="stage__col">
          <span className="eyebrow reveal">01 · The idea</span>
          <h2 className="section-title reveal">
            Like a hackathon, but you ship a <em>song.</em>
          </h2>
          <div className="stage__art" aria-hidden />
          <ul className="notes reveal">
            {ABOUT.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="stage__hint reveal">Wave over the bars · click to make a ripple</p>
        </div>
      </div>
    </section>
  )
}
