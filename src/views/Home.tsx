'use client'

import Hero from '../sections/Hero'
import About from '../sections/About'
import Schedule from '../sections/Schedule'
import Listen from '../sections/Listen'
import Prizes from '../sections/Prizes'
import Venue from '../sections/Venue'
import Team from '../sections/Team'
import Faq from '../sections/Faq'

/** The whole event on one page. Each section has its own 3D scene behind it. */
export default function Home() {
  return (
    <>
      <Hero />
      <About />
      <Schedule />
      <Listen />
      <Prizes />
      <Venue />
      <Team />
      <Faq />
    </>
  )
}
