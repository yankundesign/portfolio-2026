import { useEffect } from 'react'
import { BrowserRouter, Navigate, Routes, Route, useLocation } from 'react-router'
import { AnimatePresence } from 'framer-motion'
import HomeRoute from './routes/HomeRoute'
import ProjectRoute from './routes/ProjectRoute'
import JournalRoute from './routes/JournalRoute'
import ColophonRoute from './routes/ColophonRoute'
import CvRoute from './routes/CvRoute'
import AboutRoute from './routes/AboutRoute'
import RadioRoute from './routes/RadioRoute'
import PlaygroundRoute from './routes/PlaygroundRoute'
import NotFoundRoute from './routes/NotFoundRoute'
import InkFilters from './components/shared/InkFilters'
import PlateCarrier from './components/shared/PlateCarrier'
import { projects } from './data/projects'
import { playgroundWindow } from './interactions/playgroundWindow'
import { WashTuneProvider } from './components/shared/WashTuneContext'
import WashTuneMount from './components/shared/WashTuneMount'
import TypeTuneMount from './components/shared/TypeTuneMount'
import SpaceTuneMount from './components/shared/SpaceTuneMount'

/**
 * "/" and "/works" are one place: the homepage and its notebook, closed or
 * open. HomeRoute stays mounted across the two so the notebook can animate
 * between them; every other path renders through Routes as before.
 *
 * The playground is the one page that can lie over that place: opened from the
 * homepage's fourth line or the works page's sixth cover, it is a window that
 * grows out of what was clicked, and the page it came from stays mounted under
 * it. A direct visit to /playground (and a phone, and reduced motion) gets it
 * as an ordinary route.
 */
const SITE = 'Yankun Wang'

/** The tab's title for a path: the page first, then the name. */
function titleFor(pathname: string): string {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/') return `${SITE} — Product designer`
  if (path === '/works') return `Works — ${SITE}`
  if (path === '/cv') return `Résumé — ${SITE}`
  if (path === '/about') return `About — ${SITE}`
  if (path === '/colophon') return `Colophon — ${SITE}`
  if (path === '/radio') return `Radio — ${SITE}`
  if (path === '/playground') return `Playground — ${SITE}`
  if (path.startsWith('/journal/')) return `Journal — ${SITE}`
  if (path.startsWith('/experiments/')) return SITE
  const project = /^\/works\/([^/]+)$/.exec(path)
  const title = project && projects.find((p) => p.slug === project[1])?.title
  return title ? `${title} — ${SITE}` : `Page not found — ${SITE}`
}

function AnimatedRoutes() {
  const location = useLocation()
  // The page the playground lies over, when it was opened over one.
  const under = location.pathname === '/playground' ? playgroundWindow.under(location.state) : null
  const isHome = location.pathname === '/' || location.pathname === '/works' || under !== null
  useEffect(() => {
    document.title = titleFor(location.pathname)
  }, [location.pathname])
  return (
    <>
    <AnimatePresence mode="wait">
      {isHome ? <HomeRoute key="home" covered={under ?? undefined} /> : (
      <Routes location={location} key={location.pathname}>
        <Route path="/works/:slug" element={<ProjectRoute />} />
        <Route path="/cv" element={<CvRoute />} />
        <Route path="/about" element={<AboutRoute />} />
        <Route path="/radio" element={<RadioRoute />} />
        <Route path="/playground" element={<PlaygroundRoute />} />
        <Route path="/works/build-with-ai" element={<Navigate to="/playground" replace />} />
        <Route path="/experiments/data-specimen" element={<DataSpecimenRedirect />} />
        <Route path="/experiments/data-specimen/" element={<DataSpecimenRedirect />} />
        <Route path="/journal/:slug" element={<JournalRoute />} />
        <Route path="/colophon" element={<ColophonRoute />} />
        <Route path="*" element={<NotFoundRoute />} />
      </Routes>
      )}
    </AnimatePresence>
    {under && <PlaygroundRoute over />}
    </>
  )
}

function DataSpecimenRedirect() {
  useEffect(() => {
    window.location.replace('/experiments/data-specimen/index.html')
  }, [])

  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <WashTuneProvider>
        {/* Global SVG filter defs — referenced by url(#…) from any element. */}
        <InkFilters />
        <AnimatedRoutes />
        {/* A cover from the works page, while it is carried into its case study. */}
        <PlateCarrier />
        {/* In-production tuning overlay. Mounts only when ?tune=wash is in the
         * URL on initial render, so production traffic pays no overhead. */}
        <WashTuneMount />
        {/* The case studies' type panel: ?tune=type, on the dev server only. */}
        <TypeTuneMount />
        {/* The works page's spacing panel: ?tune=space, on the dev server only. */}
        <SpaceTuneMount />
      </WashTuneProvider>
    </BrowserRouter>
  )
}
