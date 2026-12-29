import { SETS, type Setting } from './tones';

/** The prototype's own controls: which set, and that set's two numbers. Kept in the address, so a link is a setting. */
const NAMES = ['Today', ...SETS.map((s) => s.name)];
const LIMITS: Record<keyof Setting, [min: number, max: number]> = { colour: [0, 100], light: [-12, 12] };

export function mountChrome(): void {
  const asked = new URLSearchParams(location.search);
  let current = Math.min(NAMES.length, Math.max(1, Number(asked.get('v')) || 1)) - 1;
  const set: Setting[] = SETS.map((s) => ({ ...s.rest }));
  const num = (key: keyof Setting) => {
    const n = Number(asked.get(key)), [min, max] = LIMITS[key];
    return asked.has(key) && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null;
  };
  if (current > 0) for (const key of ['colour', 'light'] as const) set[current - 1][key] = num(key) ?? set[current - 1][key];

  const sheet = document.head.appendChild(document.createElement('style'));
  const picker = document.createElement('nav');
  picker.className = 'proto-picker';
  picker.setAttribute('aria-label', 'Prototype variants');
  picker.innerHTML = `<span class="proto-picker-highlight" aria-hidden="true"></span>${NAMES.map((n) => `<button type="button" class="proto-picker-item">${n}</button>`).join('')}`;
  const panel = document.createElement('form');
  panel.className = 'tone-panel';
  panel.setAttribute('aria-label', 'Tone');
  panel.innerHTML = `
    <label>Saturation <input type="range" name="colour" min="0" max="100" step="1"><output></output></label>
    <label>Lightness <input type="range" name="light" min="-12" max="12" step="1"><output></output></label>
    <button type="button" name="reset">Reset</button><button type="button" name="copy">Copy</button>`;
  document.body.append(picker, panel);

  const highlight = picker.querySelector<HTMLElement>('.proto-picker-highlight')!;
  const items = [...picker.querySelectorAll<HTMLElement>('.proto-picker-item')];
  const inputs = [...panel.querySelectorAll('input')];
  const button = (name: string) => panel.querySelector<HTMLButtonElement>(`button[name="${name}"]`)!;
  const moveHighlight = () => {
    highlight.style.width = `${items[current].offsetWidth}px`;
    highlight.style.transform = `translateX(${items[current].offsetLeft}px)`;
  };
  const said = (key: string, v: number) => (key === 'colour' ? `${v}%` : `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}`);

  function show(): void {
    const now = set[current - 1];
    items.forEach((el, i) => {
      el.toggleAttribute('data-active', i === current);
      if (i === current) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
    });
    moveHighlight();
    sheet.textContent = now ? SETS[current - 1].css(now) : '';
    document.documentElement.toggleAttribute('data-tone', Boolean(now));
    for (const input of inputs) {
      const key = input.name as keyof Setting, v = now ? now[key] : key === 'colour' ? 100 : 0;
      input.disabled = !now;
      input.value = String(v);
      input.nextElementSibling!.textContent = said(key, v);
    }
    const rest = SETS[current - 1]?.rest;
    button('reset').disabled = !now || (now.colour === rest.colour && now.light === rest.light);
    const url = new URL(location.href);
    url.searchParams.set('v', String(current + 1));
    for (const key of ['colour', 'light'] as const) {
      if (now && now[key] !== rest[key]) url.searchParams.set(key, String(now[key])); else url.searchParams.delete(key);
    }
    try { history.replaceState(null, '', url); } catch { /* from disk, some browsers refuse */ }
  }

  const pick = (i: number) => { current = (i + NAMES.length) % NAMES.length; show(); };
  items.forEach((el, i) => el.addEventListener('click', () => pick(i)));
  for (const input of inputs) input.addEventListener('input', () => { set[current - 1][input.name as keyof Setting] = Number(input.value); show(); });
  panel.addEventListener('submit', (e) => e.preventDefault());
  button('reset').addEventListener('click', () => { set[current - 1] = { ...SETS[current - 1].rest }; show(); });
  button('copy').addEventListener('click', () => {
    const now = set[current - 1];
    const text = now ? `Works covers, tone: ${NAMES[current]} · saturation ${said('colour', now.colour)} of today’s · lightness ${said('light', now.light)}` : 'Works covers, tone: as today';
    const done = (word: string) => { button('copy').textContent = word; window.setTimeout(() => { button('copy').textContent = 'Copy'; }, 1500); };
    navigator.clipboard.writeText(text).then(() => done('Copied'), () => { window.prompt('Copy this', text); });
  });
  window.addEventListener('resize', moveHighlight);
  document.addEventListener('keydown', (e) => {
    const el = e.target as HTMLElement;
    if (el.isContentEditable || e.metaKey || e.ctrlKey || e.altKey) return;
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= NAMES.length) pick(n - 1);
    else if (el.tagName === 'INPUT') return; // the arrows are the slider's while it has them
    else if (e.key === 'ArrowRight') pick(current + 1);
    else if (e.key === 'ArrowLeft') pick(current - 1);
  });
  show();
  requestAnimationFrame(() => requestAnimationFrame(() => picker.setAttribute('data-ready', '')));
}
