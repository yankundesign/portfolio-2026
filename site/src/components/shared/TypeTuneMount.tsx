import { lazy, Suspense, useState } from 'react'

const TypeTunePanel = import.meta.env.DEV ? lazy(() => import('./TypeTunePanel')) : null

/**
 * The type panel's gate, as WashTuneMount is the wash's: it looks once, on the
 * first render, for ?tune=type.
 *
 * On the dev server only. The panel reads the case studies' class maps, and a
 * second importer makes the build split their CSS out of the main stylesheet:
 * one more request for every visitor, and another order for the rules.
 */
export default function TypeTuneMount() {
  const [asked] = useState(() => new URLSearchParams(window.location.search).get('tune') === 'type')
  if (!asked || !TypeTunePanel) return null
  return (
    <Suspense fallback={null}>
      <TypeTunePanel />
    </Suspense>
  )
}
