import { useState } from 'react'
import Transport from './jam/Transport'
import SoundBrowser from './jam/SoundBrowser'
import ChannelRack from './jam/ChannelRack'
import './Jam.css'

/**
 * The Jam Room: a tiny in-browser DAW. It drives the same sequencer as the
 * nav's play button, so editing here changes the beat the whole site plays.
 */
export default function Jam() {
  const [armed, setArmed] = useState<string | null>(null)

  return (
    <section id="jam" className="jam section">
      <div className="wrap jam__intro">
        <span className="eyebrow reveal">03 · Jam room</span>
        <h2 className="section-title reveal">
          Make a beat in <em>thirty seconds.</em>
        </h2>
        <p className="section-lede reveal">
          This is the beat playing across the site. Drag a sound onto a track, paint a few steps, press play. When
          you like it, bounce it or share the link.
        </p>
      </div>

      <div className="wrap">
        <div className="daw reveal">
          <Transport />
          <div className="daw__main">
            <SoundBrowser armed={armed} setArmed={setArmed} />
            <ChannelRack armed={armed} clearArmed={() => setArmed(null)} />
          </div>
        </div>
      </div>
    </section>
  )
}
