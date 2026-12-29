import type { ReactNode, RefObject } from 'react';
import { projects, type Project } from '../../../site/src/data/projects';
import { SKETCH_ORDER } from '../../../site/src/data/sketches';
import base from '../../../site/src/routes/HomeRoute.module.css';
import nu from './New.module.css';

interface About { onPointerEnter: (e: React.PointerEvent) => void; onPointerLeave: () => void; onClick: () => void }
interface PlayRefs { playRowRef: RefObject<HTMLLIElement | null>; playLinkRef: RefObject<HTMLAnchorElement | null> }
const PDF = '/Yankun-Wang-CV-2026.pdf';
const out = { target: '_blank', rel: 'noopener' };

/** Quiet: the menu as four lines of text, each over what is there. The words are the pages' own. */
export function QuietRows({ live, onWorks, about, playRowRef, playLinkRef }: { live: string; onWorks: () => void; about: About } & PlayRefs) {
  return (
    <ul aria-label="Pages">
      <li data-index-row data-opens-book><button type="button" onClick={onWorks}><span>Works</span><span>Control Hub, Ebb, ZAO and SAP Fieldglass</span></button></li>
      <li data-index-row><a href={PDF} {...out}><span>Résumé</span><span>One page, PDF</span></a></li>
      <li data-index-row><a href={`${live}/about`} {...out} {...about}><span>About</span><span>Hi, I’m Yankun.</span></a></li>
      <li ref={playRowRef} data-index-row><a ref={playLinkRef} href={`${live}/playground`} {...out}><span>Playground</span><span>Side projects, tools and experiments, running</span></a></li>
    </ul>
  );
}

const WORK = SKETCH_ORDER.map((slug) => projects.find((p) => p.slug === slug)).filter((p): p is Project => !!p);
const isPlay = (p: Project) => p.plate === 'cards';
const thumb = (p: Project) => p.mockup!.replace('/canvas/mockups/', '/canvas/thumbs/').replace('.png', '.webp');

/** Contents: the six works by name, in the notebook's order. */
export function ProjectRows({ live, playRowRef, playLinkRef, glyphs }: { live: string; glyphs: (text: string) => ReactNode } & PlayRefs) {
  return (
    <ul aria-label="Works">
      {WORK.map((p, i) => (
        <li key={p.slug} ref={isPlay(p) ? playRowRef : undefined} data-index-row>
          <a ref={isPlay(p) ? playLinkRef : undefined} href={p.externalUrl ?? `${live}${p.path ?? `/works/${p.slug}`}`} {...out}>
            <span className={base.n}>0{i + 1}</span>
            {glyphs(p.title)}
            <span className={`${base.arrow} ${nu.arrow}`}><span className={nu.fact}>{!isPlay(p) && p.notes?.facts[0]}</span> <span className={base.go} data-dir={p.externalUrl ? 'ne' : undefined}>{p.externalUrl ? '↗' : '→'}</span></span>
            {!isPlay(p) && <img className={nu.small} src={thumb(p)} alt="" width={640} height={400} />}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Contents: a print of each cover lies under the notebook. Pointing at a name draws its print out (New.module.css). */
export function Prints() {
  return (
    <div className={nu.prints} aria-hidden="true">
      {WORK.map((p, i) => !isPlay(p) && <img key={p.slug} src={p.mockup} alt="" width={1920} height={1200} style={{ ['--i' as string]: i }} />)}
    </div>
  );
}

/** Contents: the pages, in the top bar. */
export function BarMenu({ live, onWorks, onPoint, about }: { live: string; onWorks: () => void; onPoint: (on: boolean) => void; about: About }) {
  return (
    <nav className={nu.menu} aria-label="Pages">
      <button type="button" onClick={onWorks} onPointerEnter={() => onPoint(true)} onPointerLeave={() => onPoint(false)}>Works</button>
      <a href={PDF} {...out}>Résumé</a>
      <a href={`${live}/about`} {...out} {...about}>About</a>
    </nav>
  );
}
