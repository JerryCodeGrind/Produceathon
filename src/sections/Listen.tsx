/**
 * The listening party, the finale: every song gets played out loud in a dark
 * room. The 3D side is a turntable under a spotlight.
 */
export default function Listen({ flip }: { flip?: boolean }) {
  return (
    <section id="listen" className={`section stage section--dark ${flip ? 'stage--flip' : ''}`} data-station="turntable">
      <div className="wrap">
        <div className="stage__col">
          <span className="eyebrow reveal">03 · Listening party</span>
          <h2 className="section-title reveal">
            Every song gets <em>heard.</em>
          </h2>
          <div className="stage__art" aria-hidden />
          <p className="lede reveal">Sunday, 11:30. The lights go down and the speakers come up.</p>
          <ul className="notes reveal">
            <li>Every submission plays on the big speakers.</li>
            <li>Songs, snippets, sketches: they all get a turn.</li>
            <li>Judges score, the crowd votes.</li>
            <li>
              Then the awards <span className="quiet">· prizes, photos, and a room full of people who now have a song.</span>
            </li>
          </ul>
          <p className="stage__hint">Drag the record to give it a spin</p>
        </div>
      </div>
    </section>
  )
}
