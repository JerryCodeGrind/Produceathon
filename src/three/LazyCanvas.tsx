import { Suspense, useEffect, useState, type ReactNode } from 'react'
import { Canvas, type CanvasProps } from '@react-three/fiber'
import { useInView } from '../hooks/useInView'

type Props = Omit<CanvasProps, 'children'> & {
  children: ReactNode
  className?: string
  fallback?: ReactNode
}

/**
 * A Canvas that only mounts once it's near the viewport and stops rendering
 * when scrolled away, so several 3D scenes can live on one page cheaply.
 */
export default function LazyCanvas({ children, className, fallback, ...canvas }: Props) {
  const [ref, inView] = useInView<HTMLDivElement>('250px')
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    if (inView) setMounted(true)
  }, [inView])

  return (
    <div ref={ref} className={className} style={{ position: 'relative' }}>
      {!mounted && fallback}
      {mounted && (
        <Canvas dpr={[1, 2]} frameloop={inView ? 'always' : 'never'} {...canvas}>
          <Suspense fallback={null}>{children}</Suspense>
        </Canvas>
      )}
    </div>
  )
}
