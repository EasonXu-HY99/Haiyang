import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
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
  for (let day = Date.parse('2026-09-29'); day <= Date.parse('2026-12-19'); day += 86400000) {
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
