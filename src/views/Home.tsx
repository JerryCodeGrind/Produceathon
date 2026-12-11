'use client'

import Hero from '../sections/Hero'
import About from '../sections/About'
import Schedule from '../sections/Schedule'
import Listen from '../sections/Listen'
import Prizes from '../sections/Prizes'
import Venue from '../sections/Venue'
import Team from '../sections/Team'
import Faq from '../sections/Faq'

/**
 * The whole event on one page. Each section has its own 3D scene beside it,
 * and they take turns: text on the left, then on the right (`flip`), so each
 * scene swings in from a new side as you scroll.
 */
export default function Home() {
  return (
    <>
      <Hero />
      <About />
      <Schedule flip />
      <Listen />
      <Prizes flip />
      <Venue />
      <Team flip />
      <Faq />
    </>
  )
}
