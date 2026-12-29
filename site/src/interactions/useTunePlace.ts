import { useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from 'react'

interface Place { x: number; y: number }

function keptPlace(key: string): Place | null {
  try {
    const place = JSON.parse(localStorage.getItem(key) ?? 'null') as Place | null
    return place && Number.isFinite(place.x) && Number.isFinite(place.y) ? place : null
  } catch {
    return null
  }
}

/**
 * Where a tuning panel stands: dragged by its header, put back by a
 * double-click on it, and kept in this browser under `key`. `at` is undefined
 * until it has been moved.
 */
export function useTunePlace(key: string, panel: RefObject<HTMLElement | null>) {
  const [place, setPlace] = useState<Place | null>(() => keptPlace(key))
  const grab = useRef<Place | null>(null)

  const drag = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if ((e.target as Element).closest('button') || !panel.current) return
      const box = panel.current.getBoundingClientRect()
      grab.current = { x: e.clientX - box.left, y: e.clientY - box.top }
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (!grab.current || !panel.current) return
      const { offsetWidth } = panel.current
      setPlace({
        x: Math.min(window.innerWidth - offsetWidth, Math.max(0, e.clientX - grab.current.x)),
        y: Math.min(window.innerHeight - 48, Math.max(0, e.clientY - grab.current.y)),
      })
    },
    onPointerUp: () => {
      if (grab.current && place) localStorage.setItem(key, JSON.stringify(place))
      grab.current = null
    },
    onDoubleClick: () => {
      localStorage.removeItem(key)
      setPlace(null)
    },
  }

  // A wide window's place may be off a narrower one: hold it to what is on screen.
  const at: CSSProperties | undefined = place
    ? { left: `min(${place.x}px, calc(100vw - 336px))`, top: `min(${place.y}px, calc(100vh - 120px))`, right: 'auto', maxHeight: `calc(100vh - min(${place.y}px, calc(100vh - 120px)) - 12px)` }
    : undefined

  return { at, drag }
}
