import { useEffect, useLayoutEffect } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router';
import ChaiProject from '../components/project/ChaiProject';
import ChaiNotebook from '../components/project/ChaiNotebook';
import ControlHubAgenticProject from '../components/project/ControlHubAgenticProject';
import ControlHubAgenticNotebook from '../components/project/ControlHubAgenticNotebook';
import SapFieldglassProject from '../components/project/SapFieldglassProject';
import SapFieldglassNotebook from '../components/project/SapFieldglassNotebook';
import EbbProject from '../components/project/EbbProject';
import EbbNotebook from '../components/project/EbbNotebook';
import PixelAndPropNotebook from '../components/project/PixelAndPropNotebook';
import Grain from '../components/shared/Grain';
import { projects } from '../data/projects';
import styles from './ProjectRoute.module.css';

/**
 * /works/:slug — project detail route.
 *
 * CHAI, Control Hub Agentic, Ebb, Pixel & Prop and SAP Fieldglass share the
 * notebook layout (NotebookCase.tsx). All but Pixel & Prop have an older page,
 * at ?v=3. Build with AI became the playground: its old address goes there.
 * Other projects render a stub with the canvas-card info.
 *
 * /works/smart-search was retired in canvas v0.7 — the slug now resolves to
 * the 404 stub. Smart Search remains a proof beat *inside* the CHAI case
 * study (see chaiContent.ts), it just no longer exists as a top-level work.
 *
 * Scroll handling follows the CvRoute pattern: global html/body have
 * overflow:hidden to pin the desk scene; this route toggles them to auto
 * while mounted, then restores on unmount.
 */
export default function ProjectRoute() {
  const { slug } = useParams<{ slug: string }>();
  const location = useLocation();
  const project = projects.find((p) => p.slug === slug);
  const externalUrl = project?.externalUrl;
  const fromCanvas = (
    location.state as { fromCanvas?: unknown } | null
  )?.fromCanvas;
  const backToWorks =
    typeof fromCanvas === 'string' &&
    /^\/works(?:\?page=[1-9]\d*)?$/.test(fromCanvas)
      ? fromCanvas
      : '/works';

  // Existing project URLs still reach the live site when the card links out.
  useEffect(() => {
    if (externalUrl) window.location.replace(externalUrl);
  }, [externalUrl]);

  // Enable scroll only while this route is mounted.
  useEffect(() => {
    const prev = {
      htmlOverflow: document.documentElement.style.overflow,
      bodyOverflow: document.body.style.overflow,
    };
    document.documentElement.style.overflow = 'auto';
    document.body.style.overflow = 'auto';

    return () => {
      document.documentElement.style.overflow = prev.htmlOverflow;
      document.body.style.overflow = prev.bodyOverflow;
    };
  }, []);

  // Project-to-project links keep the browser's current scroll position unless
  // this route explicitly resets it after the new slug renders.
  useLayoutEffect(() => {
    const resetScroll = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    resetScroll();
    const frame = window.requestAnimationFrame(resetScroll);

    return () => window.cancelAnimationFrame(frame);
  }, [slug]);

  if (externalUrl) return null;
  if (slug === 'build-with-ai' || slug === 'playground') return <Navigate to="/playground" replace />;

  // The notebook case studies carry their own running head, back link
  // included. The older pages (?v=3) don't.
  const v3 = new URLSearchParams(location.search).get('v') === '3';
  const ownsHead =
    slug === 'pixel-and-prop' ||
    ((slug === 'control-hub-agentic' || slug === 'chai' || slug === 'sap-fieldglass' || slug === 'ebb') && !v3);

  return (
    <div className={styles.page}>
      <Grain />

      {!ownsHead && (
        <nav className={styles.topNav} aria-label="Primary">
          <Link to={backToWorks} className={styles.back}>
            <span aria-hidden="true">←</span>
            <span className={styles.backLabel}>back to works</span>
          </Link>
        </nav>
      )}

      <main className={styles.main}>
        {slug === 'chai' ? (
          v3 ? <ChaiProject /> : <ChaiNotebook backTo={backToWorks} />
        ) : slug === 'control-hub-agentic' ? (
          v3 ? <ControlHubAgenticProject /> : <ControlHubAgenticNotebook backTo={backToWorks} />
        ) : slug === 'sap-fieldglass' ? (
          v3 ? <SapFieldglassProject /> : <SapFieldglassNotebook backTo={backToWorks} />
        ) : slug === 'ebb' ? (
          v3 ? <EbbProject /> : <EbbNotebook backTo={backToWorks} />
        ) : slug === 'pixel-and-prop' ? (
          <PixelAndPropNotebook backTo={backToWorks} />
        ) : project ? (
          <ProjectStub project={project} />
        ) : (
          <ProjectNotFound />
        )}
      </main>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Stub for non-CHAI projects (writing still in progress)
// ---------------------------------------------------------------------------

interface ProjectStubProps {
  project: {
    slug: string;
    title: string;
    subtitle: string;
    year: string;
    impact: string;
    figNumber: number;
  };
}

function ProjectStub({ project }: ProjectStubProps) {
  const figLabel = `fig. 0${project.figNumber}`;
  return (
    <article className={styles.stub}>
      <p className={styles.stubFig}>{figLabel}</p>
      <h1 className={styles.stubTitle}>{project.title}</h1>
      <p className={styles.stubSubtitle}>
        <em>{project.subtitle}</em>
      </p>
      <p className={styles.stubMeta}>
        <span>{project.year}</span>
        <span aria-hidden="true" className={styles.stubSep}>·</span>
        <span>{project.impact}</span>
      </p>
      <div className={styles.stubBody}>
        <p className={styles.stubLabel}>Case study in progress</p>
        <p className={styles.stubDesc}>
          This project is stubbed for v1. A full write-up is on the way —
          until then, you can see it in context on the canvas.
        </p>
        <Link to="/works" className={styles.stubBack}>
          <span aria-hidden="true">←</span> back to works
        </Link>
      </div>
    </article>
  );
}

function ProjectNotFound() {
  return (
    <article className={styles.stub}>
      <p className={styles.stubFig}>404</p>
      <h1 className={styles.stubTitle}>This page is blank.</h1>
      <p className={styles.stubSubtitle}>
        <em>There's no project here.</em>
      </p>
      <div className={styles.stubBody}>
        <Link to="/works" className={styles.stubBack}>
          <span aria-hidden="true">←</span> back to works
        </Link>
      </div>
    </article>
  );
}
