/**
 * npm run deploy: build the site and put it live, in two steps.
 *
 * A deploy takes about half a minute to reach every Cloudflare server. In that
 * time a visitor can get the new page from one server and ask another, still on
 * the old version, for the new page's script. The old one doesn't have it, so
 * it answers with the page shell (public/_redirects), and public/_headers has
 * that answer cached as the script for a year. On 2026-12-21 that left the site
 * blank for part of the Bay Area.
 *
 * So no page may name a file before every server has it:
 *   1. Publish the page that is live now, with the new files beside it.
 *   2. Wait until every answer for the new files is the file.
 *   3. Publish the new page, with the last version's files still beside it.
 *
 * npm run deploy -- --dry-run does all of it except publish.
 */
import { spawn } from 'node:child_process';
import { lookup } from 'node:dns/promises';
import { constants } from 'node:fs';
import { access, cp, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import https from 'node:https';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://yankun.design';
const PROJECT = 'yankun-portfolio';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The folders public/_headers has cached for a year. */
const LONG_CACHED = ['assets', 'fonts'];

export interface Timing {
  /** The least time to wait after publishing. The checks only reach the servers near this machine. */
  settle: number;
  /** Rounds in a row with no wrong answer. */
  cleanRounds: number;
  /** Requests for each file in a round. */
  perRound: number;
  /** Between rounds. */
  pause: number;
  /** Give up after this long. */
  limit: number;
}

const TIMING: Timing = { settle: 60_000, cleanRounds: 5, perRound: 12, pause: 3_000, limit: 240_000 };

export interface ReleaseOptions {
  site: string;
  /** The finished build. It is never changed. */
  dist: string;
  /** Puts a folder live. */
  publish: (dir: string) => Promise<void>;
  timing?: Timing;
  dryRun?: boolean;
  log?: (line: string) => void;
}

interface Answer {
  status: number;
  type: string;
  /** The Cloudflare location that answered. */
  place: string;
  body: Buffer;
}

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const seconds = (ms: number) => `${Math.round(ms / 1000)} s`;

let asked = 0;
/** An address no cache has seen. A check must never be what puts a wrong answer under the real one. */
const fresh = (file: string) => `/${file}?deploy=${process.pid}-${Date.now()}-${asked++}`;

/** One request on a connection of its own, so that a round reaches as many servers as it can. */
async function ask(site: string, pathname: string, method: 'GET' | 'HEAD' = 'GET'): Promise<Answer> {
  const url = new URL(pathname, site);
  const addresses = await lookup(url.hostname, { all: true, family: 4 });
  const address = addresses[asked % addresses.length].address;
  const client = url.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    const request = client.request(
      {
        host: address,
        servername: url.hostname,
        port: url.port || undefined,
        path: url.pathname + url.search,
        method,
        headers: { host: url.host },
        agent: false,
        timeout: 10_000,
      },
      (response) => {
        const parts: Buffer[] = [];
        response.on('data', (part: Buffer) => parts.push(part));
        response.on('error', reject);
        response.on('end', () =>
          resolve({
            status: response.statusCode ?? 0,
            type: String(response.headers['content-type'] ?? ''),
            place: String(response.headers['cf-ray'] ?? '').split('-')[1] ?? 'unknown',
            body: Buffer.concat(parts),
          }),
        );
      },
    );
    request.on('timeout', () => request.destroy(new Error(`${url.pathname}: no answer in 10 s`)));
    request.on('error', reject);
    request.end();
  });
}

/** A missing file is answered with the page shell and a 200, so the type is what tells them apart. */
const isFile = (answer: Answer) => answer.status === 200 && !answer.type.startsWith('text/html');

/** The live page as it was published, without the analytics tags Cloudflare adds when it serves it:
 *  one from Pages, and one from Web Analytics for requests that look like a browser's. */
export function asPublished(html: string): string {
  return html
    .replaceAll('<!-- Cloudflare Pages Analytics -->', '')
    .replace(/<script\b[^>]*\bstatic\.cloudflareinsights\.com\b[^>]*><\/script>\n?/g, '');
}

/** Whether an answer is this page: every line of it, in order, whatever Cloudflare has added between them. */
export function isPage(html: string, page: string): boolean {
  let from = 0;
  for (const line of page.split('\n')) {
    const text = line.trim();
    const at = html.indexOf(text, from);
    if (at < 0) return false;
    from = at + text.length;
  }
  return true;
}

/** The built files a page, a script or a stylesheet asks for. */
export function assetsIn(text: string): string[] {
  const names = [...text.matchAll(/(?:assets\/|\.\/)([\w.-]+\.(?:js|css|woff2|webp|png|jpg|svg|mp4))\b/g)];
  return [...new Set(names.map((match) => `assets/${match[1]}`))];
}

/** The version that is live: its page, and every built file the page can come to ask for. */
async function readLive(site: string) {
  const answer = await ask(site, fresh(''));
  if (answer.status !== 200) throw new Error(`${site} answered ${answer.status}. Nothing was published.`);
  const page = asPublished(answer.body.toString('utf8'));
  const files = new Map<string, Buffer>();
  const missing: string[] = [];
  const named = assetsIn(page);
  const seen = new Set<string>();
  let next = named;
  while (next.length > 0) {
    next.forEach((file) => seen.add(file));
    const answers = await Promise.all(next.map(async (file) => ({ file, answer: await ask(site, fresh(file)) })));
    const found: string[] = [];
    for (const { file, answer } of answers) {
      if (isFile(answer)) {
        files.set(file, answer.body);
        if (/\.(js|css)$/.test(file)) found.push(...assetsIn(answer.body.toString('utf8')));
      } else if (named.includes(file)) {
        missing.push(file);
      }
    }
    next = [...new Set(found)].filter((file) => !seen.has(file));
  }
  return { page, files, missing };
}

async function longCachedFiles(dist: string): Promise<string[]> {
  const lists = await Promise.all(
    LONG_CACHED.map(async (folder) => {
      const entries = await readdir(path.join(dist, folder), { recursive: true, withFileTypes: true }).catch(() => []);
      return entries
        .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
        .map((entry) => path.relative(dist, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'));
    }),
  );
  return lists.flat();
}

/** Asks in rounds until every answer is right, `cleanRounds` times in a row and no sooner than `settle`. */
async function until(
  round: () => Promise<{ wrong: number; places: string[] }>,
  timing: Timing,
  log: (line: string) => void,
): Promise<boolean> {
  const start = Date.now();
  const places = new Set<string>();
  let clean = 0;
  let lastWrong: number | null = null;
  while (Date.now() - start < timing.limit) {
    const result = await round();
    result.places.forEach((place) => places.add(place));
    clean = result.wrong === 0 ? clean + 1 : 0;
    if (result.wrong > 0) lastWrong = Date.now() - start;
    if (clean >= timing.cleanRounds && Date.now() - start >= timing.settle) {
      const last = lastWrong === null ? 'no wrong answers' : `last wrong answer at ${seconds(lastWrong)}`;
      log(`  ready after ${seconds(Date.now() - start)} (${last}; answered from ${[...places].join(', ')})`);
      return true;
    }
    await sleep(timing.pause);
  }
  return false;
}

/** A request that fails counts as a wrong answer, so a dropped connection only makes the wait longer. */
async function count(requests: Promise<{ right: boolean; place: string }>[]) {
  const results = await Promise.allSettled(requests);
  return {
    wrong: results.filter((r) => r.status === 'rejected' || !r.value.right).length,
    places: results.flatMap((r) => (r.status === 'fulfilled' ? [r.value.place] : [])),
  };
}

export async function release(options: ReleaseOptions): Promise<void> {
  const { site, dist, publish, timing = TIMING, dryRun = false, log = console.log } = options;
  const page = await readFile(path.join(dist, 'index.html'), 'utf8');
  const entry = assetsIn(page).find((file) => file.endsWith('.js'));
  if (!entry) throw new Error('The build has no script in index.html. Nothing was published.');

  const [live, built] = await Promise.all([readLive(site), longCachedFiles(dist)]);
  const onLive = await Promise.all(built.map(async (file) => isFile(await ask(site, fresh(file), 'HEAD'))));
  const added = built.filter((_, i) => !onLive[i]);
  if (live.missing.length > 0) log(`Warning: the live page asks for files it doesn't have: ${live.missing.join(', ')}`);

  const stage = await mkdtemp(path.join(tmpdir(), 'portfolio-deploy-'));
  try {
    await cp(dist, stage, { recursive: true, mode: constants.COPYFILE_FICLONE });
    const kept: string[] = [];
    for (const [file, body] of live.files) {
      const target = path.join(stage, file);
      const inBuild = await access(target).then(() => true, () => false);
      if (inBuild) continue;
      await writeFile(target, body);
      kept.push(file);
    }
    log(`New files: ${added.join(', ') || 'none'}`);
    log(`Kept from the live version: ${kept.join(', ') || 'none'}`);

    if (added.length > 0) {
      log('\n1 of 3 · The new files, beside the page that is live now');
      await writeFile(path.join(stage, 'index.html'), live.page);
      if (dryRun) log('  dry run: not published');
      else await publish(stage);

      log('\n2 of 3 · Waiting until every server has them');
      if (dryRun) {
        log('  dry run: not waited for');
      } else {
        const ready = await until(
          () =>
            count(
              added.flatMap((file) =>
                Array.from({ length: timing.perRound }, async () => {
                  const answer = await ask(site, fresh(file), 'HEAD');
                  return { right: isFile(answer), place: answer.place };
                }),
              ),
            ),
          timing,
          log,
        );
        if (!ready) {
          throw new Error(
            `Some servers still don't have the new files after ${seconds(timing.limit)}. ` +
              'The page was not switched, so the site is as it was. Run it again in a few minutes.',
          );
        }
      }
    }

    log(added.length > 0 ? '\n3 of 3 · The new page' : '\nNo new files, so one step · The new page');
    await writeFile(path.join(stage, 'index.html'), page);
    if (dryRun) {
      log('  dry run: not published');
      return;
    }
    await publish(stage);
  } finally {
    await rm(stage, { recursive: true, force: true });
  }

  log('\nChecking the live site');
  const switched = await until(
    () =>
      count(
        Array.from({ length: timing.perRound }, async () => {
          const answer = await ask(site, fresh(''));
          return { right: isPage(answer.body.toString('utf8'), page), place: answer.place };
        }),
      ),
    { ...timing, settle: 0 },
    log,
  );
  if (!switched) throw new Error(`The new page was published, but some servers still answer with the old one.`);

  // The real addresses, now that every server has the files.
  const wrong: string[] = [];
  await Promise.all(
    assetsIn(page).map(async (file) => {
      const [answer, local] = await Promise.all([ask(site, `/${file}`), readFile(path.join(dist, file))]);
      if (!answer.body.equals(local)) wrong.push(`${file} (${answer.place}, ${answer.type})`);
    }),
  );
  if (wrong.length > 0) throw new Error(`The site is live, but these addresses answer with something else: ${wrong.join(', ')}`);
  log(`Live: ${site} is on ${entry}`);
}

function run(command: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: ROOT, stdio: 'inherit' });
    child.on('error', reject);
    child.on('exit', (code) =>
      code === 0 ? resolve() : reject(new Error(`${command} ${args.slice(0, 3).join(' ')} failed (exit ${code}).`)),
    );
  });
}

async function main() {
  const args = process.argv.slice(2);
  const unknown = args.filter((arg) => arg !== '--dry-run');
  if (unknown.length > 0) throw new Error(`Unknown option ${unknown.join(' ')}. The only one is --dry-run.`);
  // Without the extra --, npm keeps the flag for itself and passes it on here.
  const dryRun = args.includes('--dry-run') || process.env.npm_config_dry_run === 'true';

  await run('npm', ['run', 'build']);
  await release({
    site: SITE,
    dist: path.join(ROOT, 'dist'),
    dryRun,
    publish: (dir) =>
      run('npx', ['wrangler', 'pages', 'deploy', dir, `--project-name=${PROJECT}`, '--branch=main', '--commit-dirty=true']),
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error(`\nDeploy stopped: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  });
}
