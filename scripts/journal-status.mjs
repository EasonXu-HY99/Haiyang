import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { auditJournal } from './audit-journal.mjs';

const site = 'https://haiyangxu.netlify.app';
const root = fileURLToPath(new URL('../', import.meta.url));
const page = post => '/articles/' + post.slug + '.html';
const byDate = posts => new Map(posts.map(post => [post.date, post]));

export function planPublication(local, main, live, now = new Date()) {
  const audit = auditJournal(main, now);
  const draft = auditJournal(local, now);
  const errors = [...new Set([...audit.errors, ...draft.errors])];
  const worktree = byDate(local), remote = byDate(main), online = byDate(live);
  const resume = [], sync = [], deployment = [], review = [];
  if (online.size !== live.length) errors.push('Duplicate date on the website');
  if (new Set(live.map(row => row.url)).size !== live.length) errors.push('Duplicate article URL on the website');
  for (const row of live) {
    if (!/^\/articles\/\d{4}-\d{2}-\d{2}-[a-z0-9-]+\.html$/.test(row.url) ||
        !row.url.startsWith('/articles/' + row.date + '-') || !row.title) {
      errors.push('Invalid website entry for ' + row.date);
    }
    if (!remote.has(row.date)) errors.push('Website date absent from main ' + row.date);
  }
  for (const [date, post] of remote) {
    if (!worktree.has(date)) sync.push(date);
    else if (!isDeepStrictEqual(worktree.get(date), post)) review.push(date);
    const found = online.get(date);
    if (!found || found.url !== page(post) || found.title !== post.title) deployment.push(date);
  }
  for (const date of worktree.keys()) if (!remote.has(date)) resume.push(date);
  const missing = audit.missing.filter(date => !worktree.has(date) && !online.has(date));
  // An incomplete read or a conflicting archive must never authorize another edition.
  const write = errors.length || sync.length || review.length ? [] : missing;
  const pending = [missing, resume, sync, deployment, review, errors].some(list => list.length);
  return {
    current: !pending, dueThrough: audit.dueThrough, editions: remote.size,
    write, resume, sync, review, deployment, errors
  };
}

async function download(path) {
  for (let attempt = 1; ; attempt++) {
    try {
      const result = await fetch(site + path, { cache: 'no-store', signal: AbortSignal.timeout(20000) });
      if (!result.ok) throw new Error(path + ' returned HTTP ' + result.status);
      return await result.text();
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise(done => setTimeout(done, attempt * 2000));
    }
  }
}

export function checkPages(posts, home, archive, sitemap, article) {
  const sorted = [...posts].sort((a,b) => b.date.localeCompare(a.date));
  const latest = sorted[0];
  const errors = [];
  // Netlify's pretty URLs drop .html and may rewrite quotation marks.
  const dates = [...archive.matchAll(/<time datetime=["'](\d{4}-\d{2}-\d{2})["']/g)].map(m => m[1]);
  const links = new Set([...archive.matchAll(/href=["'](\/articles\/[\w-]+)(?:\.html)?["']/g)].map(m => m[1]));
  if (!isDeepStrictEqual(dates, sorted.map(post => post.date))) errors.push('Archive dates differ from main');
  for (const post of sorted) {
    if (!links.has('/articles/' + post.slug) || !sitemap.includes(site + page(post) + '</loc>'))
      errors.push('Missing archive or sitemap link ' + post.date);
  }
  const announced = home.match(/class=["']announcement["'] href=["']\/articles\/([\w-]+)(?:\.html)?["']/);
  if (announced?.[1] !== latest.slug) errors.push('Homepage is out of date');
  const title = latest.title.replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  if (!article.includes('<time datetime="' + latest.date + '">') || !article.includes('<h1>' + title + '</h1>') ||
      !article.includes('class="story-example"') || !article.includes('class="article-body"') ||
      (latest.date >= '2026-12-20' && !article.includes('class="figure-detail"'))) {
    errors.push('Incomplete or stale article for ' + latest.date);
  }
  return errors;
}

async function status() {
  const git = (...args) => execFileSync('git', args, {
    cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, timeout: 60000,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' }
  }).trim();
  // The scheduled GitHub check checks out main explicitly. Local runs always refresh it.
  const ci = process.env.GITHUB_ACTIONS === 'true' && process.argv.includes('--checked-out-main');
  if (!ci) git('fetch', '--quiet', '--no-tags', 'origin', 'refs/heads/main:refs/remotes/origin/main');
  const revision = git('rev-parse', ci ? 'HEAD' : 'origin/main');
  const main = JSON.parse(git('show', revision + ':site/journal.json'));
  const local = JSON.parse(await readFile(resolve(root, 'site/journal.json'), 'utf8'));
  const live = JSON.parse(await download('/briefings.json'));
  if (!Array.isArray(live) || !live.length) throw new Error('Empty or invalid live archive');
  const plan = planPublication(local, main, live);
  if (!plan.errors.length && !plan.deployment.length) {
    const latest = main.reduce((a,b) => a.date > b.date ? a : b);
    const pages = await Promise.all(['/', '/ai', '/sitemap.xml', page(latest)].map(download));
    plan.errors.push(...checkPages(main, ...pages));
    if (plan.errors.length) {
      plan.current = false;
      plan.write = [];
    }
  }
  console.log(JSON.stringify({ revision, ...plan }, null, 2));
  if (plan.errors.length || (!plan.current && process.argv.includes('--strict'))) process.exitCode = 1;
}

if (resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) {
  status().catch(error => {
    console.error('Publication check failed. Verify the archives before writing.', error.message);
    process.exitCode = 1;
  });
}
