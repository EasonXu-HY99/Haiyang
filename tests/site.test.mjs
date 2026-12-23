import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { auditJournal } from '../scripts/audit-journal.mjs';
import { planPublication, checkPages } from '../scripts/journal-status.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const html = await readFile(path.join(root,'dist/index.html'),'utf8');
test('all local landing-page assets, downloads, notes, and anchors resolve', async () => {
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]));
  for (const [, link] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:)/.test(link)) continue;
    if(link.startsWith('#')) assert.ok(ids.has(link.slice(1)),`Missing anchor ${link}`);
    else await access(path.join(root,'dist',link));
  }
});
test('current role and scope are accurate; excluded projects remain absent', () => {
  assert.match(html,/Engineer/); assert.match(html,/Jun 2025 – Present/);
  assert.match(html,/BlueVoyant/); assert.match(html,/Microsoft Defender/);
  assert.doesNotMatch(html,/IntelliPath|Intellipipe|Finance Calendar|\{\{\w+\}\}/i);
});
test('the portfolio links all eight demos in a cycle and includes them in search and sitemap', async () => {
  const demos = ['selene', 'matinee', 'relay', 'kiso', 'loopline', 'osteria', 'studio', 'ledger'];
  assert.deepEqual([...html.matchAll(/href="work\/([a-z]+)\.html"/g)].map(match => match[1]), demos);
  const sitemap = await readFile(path.join(root, 'dist/sitemap.xml'), 'utf8');
  const search = await readFile(path.join(root, 'dist/assets/portfolio.js'), 'utf8');
  assert.doesNotMatch(html + search, /#firewall|Traffic simulation|Launch spacecraft flyby/i);
  for (const [i, name] of demos.entries()) {
    const url = `work/${name}.html`;
    assert.ok(html.includes(`href="${url}"`) && html.includes(`src="work/${name}-preview.jpg"`));
    assert.ok(sitemap.includes('/' + url) && search.includes('/' + url));
    const demo = await readFile(path.join(root, 'dist', url), 'utf8');
    assert.ok(demo.includes('href="/#work"'));
    const next = demos[(i + 1) % demos.length];
    assert.ok(demo.includes(`href="/work/${next}.html"`));
    for (const [, asset] of demo.matchAll(/(?:src|href)="([^":#?]+\.(?:js|css|jpg|woff2|webp|svg))"/g)) {
      await access(path.join(root, 'dist', asset.startsWith('/') ? '' : 'work', asset));
    }
  }
});
test('previous experience and contact URLs lead to the current résumé', async () => {
  for(const [file,anchor] of [['projects.html','experience'],['contact.html','contact']]){
    const page=await readFile(path.join(root,'dist',file),'utf8');
    assert.ok(page.includes(`url=/#${anchor}`));
  }
});
test('PDF download is a nonempty PDF document', async()=>{
  const pdf=await readFile(path.join(root,'dist/resume.pdf'));
  assert.equal(pdf.subarray(0,5).toString(),'%PDF-');assert.ok(pdf.length>3000);
});
test('retired content is excluded from deployment and discovery',async()=>{
  for(const retired of ['cybersecurity.html','tools.html','cloud.html','cyberArk.html','coding.html','github.html','posts','cybertools','search.json']) {
    await assert.rejects(access(path.join(root,'dist',retired)), {code:'ENOENT'});
  }
  const sitemap=await readFile(path.join(root,'dist/sitemap.xml'),'utf8');
  assert.doesNotMatch(sitemap,/\/(?:cloud|coding|cybertools|posts)(?:[/.<])/);
  const journal=await readFile(path.join(root,'dist/ai.html'),'utf8');
  assert.doesNotMatch(journal,/no new articles published yet|\{\{articles\}\}/);
  assert.doesNotMatch(journal,/20 Useful ChatGPT|CVE-2025-184XX/);
});
test('uploaded resume and photo are published byte-for-byte',async()=>{
  for(const [source,dest] of [['site/resume.pdf','dist/resume.pdf'],['site/assets/portrait.jpg','dist/assets/portrait.jpg']]) {
    assert.deepEqual(await readFile(path.join(root,source)),await readFile(path.join(root,dest)));
  }
  assert.match(html,/assets\/portrait\.jpg/);
});

test('journal articles are discoverable and local article links resolve', async()=>{
  const posts=JSON.parse(await readFile(path.join(root,'site/journal.json'),'utf8'));
  const journal=await readFile(path.join(root,'dist/ai.html'),'utf8');
  const sitemap=await readFile(path.join(root,'dist/sitemap.xml'),'utf8');
  for(const post of posts){
    const url=`/articles/${post.slug}.html`;
    assert.ok(journal.includes(url));assert.ok(sitemap.includes(url));
    const article=await readFile(path.join(root,'dist',url),'utf8');
    assert.match(article,/AI-assisted/);
    assert.ok(article.includes(post.date));
    for(const [,link] of article.matchAll(/(?:href|src)="([^"]+)"/g)){
      if(link.startsWith('https:'))continue;
      const [file,anchor]=link.split('#');
      if(file) await access(path.join(root,'dist',file));
      if(anchor) {
        const target=file==='/'?html:article;
        assert.ok(target.includes('id="'+anchor+'"'),'Missing navigation target '+link);
      }
    }
  }
  assert.ok(html.includes(`/articles/${posts.sort((a,b)=>b.date.localeCompare(a.date))[0].slug}.html`));
});

test('site search contains exactly one result for each briefing',async()=>{
  const index=JSON.parse(await readFile(path.join(root,'dist/briefings.json'),'utf8'));
  const posts=JSON.parse(await readFile(path.join(root,'site/journal.json'),'utf8')).sort((a,b)=>b.date.localeCompare(a.date));
  assert.deepEqual(index.map(({url,date,title})=>[url,date,title]),posts.map(p=>['/articles/'+p.slug+'.html',p.date,p.title]));
  for(const [i,result] of index.entries())for(const story of posts[i].items)assert.ok(result.keywords.includes(story.title));
});

test('journal preserves daily coverage, examples, source artwork and image credits', async () => {
  const posts = JSON.parse(await readFile(path.join(root, 'site/journal.json'), 'utf8'));
  const byDate = new Map(posts.map(post => [post.date, post]));
  assert.equal(byDate.size, posts.length);
  // Protect the audited interval without blocking new editions if a future day needs a backfill.
  for (let day = Date.parse('2026-09-29'); day <= Date.parse('2026-12-21'); day += 86400000) {
    const date = new Date(day).toISOString().slice(0, 10);
    assert.ok(byDate.has(date), 'Missing edition on ' + date);
  }
  const archive = await readFile(path.join(root, 'dist/ai.html'), 'utf8');
  for (const post of posts) {
    const article = await readFile(path.join(root, 'dist/articles', post.slug + '.html'), 'utf8');
    const images = [post.cover, ...post.items.map(item => item.image)].filter(Boolean);
    assert.equal((article.match(/class="story-example"/g) || []).length,
      post.items.filter(item => item.example).length, post.date);
    assert.equal((article.match(/class="figure-detail"/g) || []).length, images.length, post.date);
    if (images.length) assert.ok(archive.includes(images[0].src.replaceAll('&', '&amp;')), post.date);
    for (const image of images) {
      if (image.licenseUrl) assert.ok(article.includes(image.licenseUrl.replaceAll('&', '&amp;')), post.date);
    }
  }
});

test('the Singapore audit lists every overdue date, including missed runs and the exact 20:00 boundary', () => {
  const sample = date => ({
    date, slug: date + '-ai-briefing', visual: {},
    items: [{ source: 'https://example.org/' + date, example: 'Check the totals.' }]
  });
  const entries = ['2026-10-02', '2026-09-29'].map(sample);
  const due = time => auditJournal(entries, new Date(time)).missing;
  assert.deepEqual(due('2026-10-03T11:59:59Z'), ['2026-09-30','2026-10-01']);
  assert.deepEqual(due('2026-10-03T12:00:00Z'), ['2026-09-30','2026-10-01','2026-10-03']);
  entries.push(...['2026-09-30','2026-10-01','2026-10-03'].map(sample));
  assert.deepEqual(due('2026-10-04T01:15:00+08:00'), []);
});

test('the journal rejects duplicate and invalid dates, missing imagery and empty examples', () => {
  const entry = { date: '2026-12-20', slug: '2026-12-20-ai-briefing', visual: {},
    items: [{ example: 'Check the totals.', source: 'https://example.org/news/' }] };
  const errors = (...entries) => auditJournal(entries).errors.join('\n');
  assert.match(errors(entry), /Missing source image/);
  entry.cover = {src: 'https://example.org/figure.png', source: 'https://example.org/credit',
    caption: 'Measurement procedure', credit: 'Author', alt: 'Procedure', width: 600, height: 400};
  assert.equal(errors(entry), '');
  assert.match(errors({...entry, cover: {...entry.cover, height: 0}}), /Invalid image/);
  assert.match(errors({...entry, cover: {...entry.cover, license: 'CC BY 4.0'}}), /Incomplete image licence/);
  assert.match(errors({...entry, items: [{...entry.items[0], source: 'bad link'}]}), /Invalid HTTPS source/);
  assert.match(errors(entry, entry), /Duplicate date/);
  assert.match(errors(entry, entry), /Duplicate slug/);
  assert.match(errors({...entry, date: '2026-11-31', slug: '2026-11-31-ai-briefing'}), /Invalid date/);
  assert.match(errors({...entry, slug: '2026-12-19-ai-briefing'}), /Invalid date/);
  assert.match(errors({...entry, items: [{...entry.items[0], example: '   '}]}), /Missing practical example/);
  assert.match(errors({...entry, items: [{...entry.items[0], image: entry.cover}]}), /Repeated image/);
  const followup = {date:'2026-12-21',slug:'2026-12-21-ai-briefing',cover:entry.cover,
    items: [{...entry.items[0],source:'https://example.org/news?utm_source=feed#results'}]};
  assert.match(errors(entry, followup), /Repeated image/);
  assert.equal(auditJournal([entry, followup]).repeatedSources.length, 1);
});

const issue = date => ({
  date, slug: date + '-ai-briefing', title: 'Briefing ' + date, visual: {},
  items: [{ source: 'https://example.org/' + date, example: 'Check the totals.' }]
});
const published = posts => posts.map(({ date, title, slug }) => ({ date, title, url: '/articles/' + slug + '.html' }));
const first = issue('2026-09-29'), second = issue('2026-09-30'), third = issue('2026-10-01');
const deadline = new Date('2026-10-01T20:00:00+08:00');

test('an early run, a missed evening and repeated morning retries only select genuinely absent dates', () => {
  const inspect = (posts, time) => planPublication(posts, posts, published(posts), new Date(time));
  assert.deepEqual(inspect([first], '2026-10-01T19:59:25+08:00').write, [second.date]);
  assert.deepEqual(inspect([first], deadline).write, [second.date, third.date]);
  assert.deepEqual(inspect([first, third], '2026-10-02T08:00:00+08:00').write, [second.date]);
  for (const time of ['2026-10-01T22:00:00+08:00','2026-10-02T08:00:00+08:00']) {
    const plan = inspect([first, second, third], time);
    assert.ok(plan.current);
    assert.deepEqual(plan.write, []);
  }
});

test('interrupted edits, concurrent pushes and a lagging deploy never request a second draft', () => {
  const before = [first, second], after = [...before, third];
  const cases = [
    [after, before, before, 'resume'],
    [before, after, after, 'sync'],
    [after, after, before, 'deployment'],
    [[...before, {...third, title:'Different draft'}], after, after, 'review']
  ];
  for (const [local, remote, live, action] of cases) {
    const plan = planPublication(local, remote, published(live), deadline);
    assert.equal(plan.current, false);
    assert.deepEqual(plan.write, []);
    assert.deepEqual(plan[action], [third.date]);
  }
});

test('disagreements and duplicates block new editions until the archives have been reconciled', () => {
  for (const [local, remote, live] of [
    [[first], [first], [first, second]],
    [[first], [first], [first, first]],
    [[first, first], [first], [first]],
    [[first], [first, first], [first]]
  ]) {
    const plan = planPublication(local, remote, published(live), deadline);
    assert.ok(plan.errors.length);
    assert.equal(plan.current, false);
    assert.deepEqual(plan.write, []);
  }
});

test('the publication check recognizes pretty links and catches stale pages even with a current feed', async () => {
  const load = name => readFile(path.join(root, 'dist', name), 'utf8');
  const posts = JSON.parse(await readFile(path.join(root, 'site/journal.json'), 'utf8'));
  const latest = posts.reduce((a,b) => a.date > b.date ? a : b);
  const pages = await Promise.all(['index.html','ai.html','sitemap.xml','articles/'+latest.slug+'.html'].map(load));
  assert.deepEqual(checkPages(posts, ...pages), []);
  const pretty = value => value.replace(/href="(\/articles\/[\w-]+)\.html"/g, "href='$1'");
  assert.deepEqual(checkPages(posts, pretty(pages[0]), pretty(pages[1]), ...pages.slice(2)), []);
  for (const i of pages.keys()) {
    const stale = [...pages];
    stale[i] = '<html>Generating the site</html>';
    assert.ok(checkPages(posts, ...stale).length);
  }
});
