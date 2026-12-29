import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useReducedMotion } from '../../../../site/src/interactions/useReducedMotion';
import { spread, type Spread } from './spread';

/** `brief` is `from` where the book is small, `short` is `say` there; `full` is `say` where the words can wrap, on a phone. */
interface Work { href: string; name: string; from: string; brief?: string; go: string; say: string; short?: string; full?: string; cover: (on: boolean, big: boolean) => ReactNode }

const SITE = 'https://yankun.design';
const A = '/covers';

/** Pointed at, it plays its six states; at rest it is planning. */
function Thinking({ on }: { on: boolean }) {
  const [at, setAt] = useState(1);
  useEffect(() => {
    if (!on) return;
    const next = () => setAt((i) => (i + 1) % 6), first = window.setTimeout(next, 120), id = window.setInterval(next, 900);
    return () => { window.clearTimeout(first); window.clearInterval(id); setAt(1); };
  }, [on]);
  return (
    <div className="cover playground">
      <div className="under" />
      {Array.from({ length: 6 }, (_, i) => [
        <img key={`t${i}`} className="card" src={`${A}/think-${i}.webp`} data-on={i === at || undefined} alt={i === 1 ? 'Thinking states: a small brushed character on a card, planning.' : ''} />,
        <img key={`d${i}`} className="dock" src={`${A}/dock-${i}.webp`} data-on={i === at || undefined} alt="" />,
      ])}
    </div>
  );
}

/** Three of its screens. Pointed at, the middle phone plays the recording: TikTok tapped, Ebb in front of it, three breaths, turned back. */
function Ebb({ on }: { on: boolean }) {
  const film = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const v = film.current;
    if (!v || !on) return;
    v.currentTime = 0;
    void v.play().catch(() => undefined);
    return () => { v.pause(); setPlaying(false); };
  }, [on]);
  return (
    <div className="cover ebb">
      <div className="phone side left"><img src={`${A}/ebb-welcome.webp`} alt="" /></div>
      <div className="phone side right"><img src={`${A}/ebb-home.webp`} alt="" /></div>
      <div className="phone middle">
        <img src={`${A}/ebb-pause.webp`} alt="Ebb on an iPhone: “Three breaths, then in.” over a line that rises and falls with each breath." />
        <video ref={film} src={`${A}/ebb-run.mp4`} muted loop playsInline preload="none" aria-hidden="true" data-on={playing || undefined} onPlaying={() => setPlaying(true)} />
      </div>
    </div>
  );
}

const glass = (name: string, i: number, alt = '') => <img className="win" style={{ '--n': i } as CSSProperties} src={`${A}/sap-${name}.webp`} alt={alt} />;

const [WORKFLOWS, ASSISTANT, FIELDGLASS, EBB, ZAO, PLAYGROUND]: Work[] = [
  {
    href: `${SITE}/works/control-hub-agentic`, name: 'Control Hub Workflows', from: 'Cisco Webex', go: 'Read',
    say: 'Workflows admins build once, check, and run',
    cover: () => <div className="cover workflows"><div className="move"><img className="win" src={`${A}/builder.webp`} alt="The workflow builder, editing Clone user settings: its list of activities, and a compatibility check that splits into two paths, copy the settings, or explain what blocks the copy." /></div></div>,
  },
  {
    href: `${SITE}/works/chai`, name: 'Control Hub AI Assistant', from: 'Cisco Webex', brief: 'Cisco', go: 'Read',
    say: 'An AI assistant for IT admins',
    cover: (_, big) => (big ? (
      <div className="cover assistant pair">
        <img className="win" src={`${A}/assistant-home.webp`} alt="Cisco AI Assistant, docked, before a question: How can I help today?" />
        <img className="win" src={`${A}/assistant-list.webp`} alt="The same panel, asked which devices need to be refreshed: a table of them, and the full list to download." />
      </div>
    ) : <div className="cover assistant"><div className="move"><img className="win" src={`${A}/assistant-panel.webp`} alt="Cisco AI Assistant answering a question about a report with a bar chart of four weeks." /></div></div>),
  },
  {
    href: `${SITE}/works/sap-fieldglass`, name: 'SAP Fieldglass', from: 'Enterprise SaaS', brief: 'Enterprise', go: 'Read',
    say: 'Vendor management workflows', full: 'Simplified vendor management workflows',
    cover: () => <div className="cover fieldglass">{glass('admin', 0)}{glass('procurement', 1)}{glass('hiring', 2)}{glass('pmo', 3, 'Four SAP Fieldglass homepages, one in front of the other, one for each role, each with its own colour.')}</div>,
  },
  {
    href: `${SITE}/works/ebb`, name: 'Ebb', from: 'iOS app', go: 'Read',
    say: 'A pause between the tap and the feed', short: 'A pause between tap and feed',
    cover: (on) => <Ebb on={on} />,
  },
  {
    href: 'https://zaoui.dev/', name: 'ZAO', from: 'Design system', go: 'Visit ↗',
    say: 'Learning by building one with AI', full: 'Learning design systems by building one with AI',
    cover: () => <div className="cover zao"><div className="move"><img className="win" src={`${A}/zao.webp`} alt="A workspace built from ZAO’s components, close up: a storage card with a ring at 68%." /></div></div>,
  },
  {
    href: `${SITE}/playground`, name: 'Playground', from: 'Interaction', go: 'Open',
    say: 'Side projects and experiments', full: 'Side projects, tools and experiments, running',
    cover: (on) => <Thinking on={on} />,
  },
];

/** Page by page, left page first, and how many of them are large. */
const SPREADS: Record<Spread, { works: Work[]; big: Work[] }> = {
  one: { works: [WORKFLOWS, ASSISTANT, FIELDGLASS, EBB, ZAO, PLAYGROUND], big: [WORKFLOWS, EBB] },
  two: { works: [WORKFLOWS, ASSISTANT, EBB, FIELDGLASS, ZAO, PLAYGROUND], big: [WORKFLOWS, ASSISTANT] },
};

function One({ work, big, phone }: { work: Work; big: boolean; phone?: boolean }) {
  const still = useReducedMotion();
  const [on, setOn] = useState(false);
  return (
    <a
      className="work" href={work.href}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOn(true); }} onPointerLeave={() => setOn(false)}
    >
      {work.cover(on && !still, big)}
      <span className="words">
        <span className="name">{work.name}</span>
        <span className="slot"><span className="is" data-brief={work.brief}><span>{work.from}</span></span><span className="go" aria-hidden="true">{work.go}</span></span>
        <span className="say" data-short={phone ? undefined : work.short}><span>{(phone && work.full) || work.say}</span></span>
      </span>
    </a>
  );
}

/** The works page: six pictures, printed on the two pages of the notebook. */
export default function Works({ phone }: { phone?: boolean }) {
  const { works, big } = SPREADS[spread];
  return (
    <ul className="works" data-spread={spread} aria-label="Works">
      {works.map((w) => <li key={w.name} data-big={big.includes(w) || undefined}><One work={w} big={big.includes(w)} phone={phone} /></li>)}
    </ul>
  );
}

/** On a phone there is no spread: the same six, the same way, on plain paper. */
export function WorksOnAPhone({ onClose }: { onClose: () => void }) {
  return (
    <div className="phone-page">
      <header><button type="button" onClick={onClose}>← Home</button></header>
      <h1>Works</h1>
      <Works phone />
    </div>
  );
}
