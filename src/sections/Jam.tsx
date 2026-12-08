import { useState } from 'react'
import LazyCanvas from '../three/LazyCanvas'
import Transport from './jam/Transport'
import SoundBrowser from './jam/SoundBrowser'
import ChannelRack from './jam/ChannelRack'
import KeysStrip from './jam/KeysStrip'
import Visualizer from './jam/Visualizer'
import { useJam } from '../store/jam'
import { useInView } from '../hooks/useInView'
import './Jam.css'

/**
 * The Jam Room: a tiny in-browser DAW. It drives the same sequencer as the
 * nav's play button, so editing here changes the beat the whole site dances to.
 */
export default function Jam() {
  const [armed, setArmed] = useState<string | null>(null)
  const [ref, inView] = useInView<HTMLElement>('0px')
  const preset = useJam((s) => s.presetName)

  return (
    <section ref={ref} id="jam" className="jam section">
      <div className="wrap jam__intro">
        <div>
          <span className="eyebrow reveal">Track 03 · the jam room</span>
          <h2 className="section-title reveal">
            Make a beat in <em>thirty seconds.</em>
          </h2>
        </div>
        <div className="jam__how reveal">
          <p className="section-lede">
            This is the beat playing across the whole site. Tweak it, wreck it, make it yours. Everything here is
            synthesized live in your browser.
          </p>
          <ol className="jam__steps mono">
            <li>
              <b>1</b> Drag a sound onto a track (or drop your own .wav)
            </li>
            <li>
              <b>2</b> Click or paint the steps
            </li>
            <li>
              <b>3</b> Hit play, then bounce it or share the link
            </li>
          </ol>
        </div>
      </div>

      <div className="wrap">
        <div className="daw reveal">
          <div className="daw__titlebar mono">
            <span className="arr__lights">
              <i />
              <i />
              <i />
            </span>
            <span>{preset.toLowerCase().replace(/\s+/g, '_')}.prj</span>
            <span className="daw__brand">produceathon studio</span>
          </div>
          <Transport />
          <div className="daw__main">
            <SoundBrowser armed={armed} setArmed={setArmed} />
            <ChannelRack armed={armed} clearArmed={() => setArmed(null)} />
            <div className="daw__viz">
              <LazyCanvas className="daw__viz-canvas" camera={{ position: [0, 3.2, 6.2], fov: 38 }}>
                <Visualizer />
              </LazyCanvas>
              <span className="daw__viz-label mono">MASTER</span>
            </div>
          </div>
          <KeysStrip active={inView} />
        </div>
      </div>
    </section>
  )
}
