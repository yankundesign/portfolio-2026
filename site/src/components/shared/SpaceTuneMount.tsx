import { lazy, Suspense, useState } from 'react'

const SpaceTunePanel = import.meta.env.DEV ? lazy(() => import('./SpaceTunePanel')) : null

/**
 * The spacing panel's gate: it looks once, on the first render, for
 * ?tune=space. On the dev server only, for TypeTuneMount's reason: the panel
 * reads the works list's class map, and a second importer splits the build's CSS.
 */
export default function SpaceTuneMount() {
  const [asked] = useState(() => new URLSearchParams(window.location.search).get('tune') === 'space')
  if (!asked || !SpaceTunePanel) return null
  return (
    <Suspense fallback={null}>
      <SpaceTunePanel />
    </Suspense>
  )
}
