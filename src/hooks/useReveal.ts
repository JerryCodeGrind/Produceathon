import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/** Adds `.is-in` to every `.reveal` element as it scrolls into view. */
export function useReveal() {
  const { pathname } = useLocation()
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-in')
            io.unobserve(e.target)
          }
        }),
      { rootMargin: '0px 0px -8% 0px' },
    )
    const scan = () => document.querySelectorAll('.reveal:not(.is-in)').forEach((el) => io.observe(el))
    scan()
    // pages are lazy-loaded, so rescan when the DOM changes
    const mo = new MutationObserver(scan)
    mo.observe(document.body, { childList: true, subtree: true })
    return () => {
      io.disconnect()
      mo.disconnect()
    }
  }, [pathname])
}
