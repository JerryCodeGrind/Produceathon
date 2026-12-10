
/**
 * The listening party, the finale: every song gets played out loud in a dark
 * room. The 3D side is a turntable under a spotlight.
 */
export default function Listen() {
  return (
    <section id="listen" className="section stage section--dark" data-station="turntable">
      <div className="wrap">
        <div className="stage__col">
          <span className="eyebrow reveal">03 · Listening party</span>
          <h2 className="section-title reveal">
            Every song gets <em>heard.</em>
          </h2>
          <div className="stage__art" aria-hidden />
          <ul className="notes reveal">
            <li>Sunday at 11:30 the lights go down.</li>
            <li>Every submission plays on the big speakers.</li>
            <li>Songs, snippets, sketches: they all get a turn.</li>
            <li>Judges score, the crowd votes.</li>
          </ul>

          <h3 className="subhead reveal">Then the awards</h3>
          <ul className="notes reveal">
            <li>Prizes, photos, and a room full of people who now have a song.</li>
          </ul>
          <p className="stage__hint">Drag the record to give it a spin</p>
        </div>
      </div>
    </section>
  )
}
