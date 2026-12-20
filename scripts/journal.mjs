import { header, footer, head, icon } from './chrome.mjs';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const esc = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const imageTag = (media, eager = false) => '<img src="'+esc(media.src)+'" alt="'+esc(media.alt)+'" width="'+esc(media.width)+'" height="'+esc(media.height)+'" loading="'+(eager?'eager':'lazy')+'" decoding="async" referrerpolicy="no-referrer">';
function figure(media, cover = false) {
  if (!media) return '';
  const license = media.licenseUrl ? ' · <a href="'+esc(media.licenseUrl)+'">'+esc(media.license)+'</a>' : '';
  const picture = '<a class="figure-detail" href="'+esc(media.src)+'">'+imageTag(media,cover)+
    '<span>View full size ↗</span></a>';
  return '<figure class="news-image '+(cover?'article-cover':'story-image')+'">'+picture+
    '<figcaption>'+esc(media.caption)+' <span>Image by <a href="'+esc(media.source)+'">'+esc(media.credit)+'</a>'+license+'.</span></figcaption></figure>';
}
const example = item => item.example
  ? '<details class="story-example"><summary>Practical example</summary><p>'+esc(item.example)+'</p></details>'
  : '';
export async function buildJournal(root, out) {
  const posts = JSON.parse(await readFile(path.join(root, 'site/journal.json'), 'utf8')).sort((a,b) => b.date.localeCompare(a.date));
  const seen = new Set(), slugs = new Set();
  const card = (post, visual = false) => {
    const preview = visual && (post.cover || post.items.find(item=>item.image)?.image);
    return `<article data-topics="${esc([post.scope,...post.items.map(item=>item.title)].join(' '))}" class="journal-entry${preview ? ' journal-entry-visual' : ''}">${preview ? '<a class="journal-image-link" href="/articles/'+esc(post.slug)+'.html">'+imageTag(preview)+'</a>' : ''}<div><p class="eyebrow"><time datetime="${esc(post.date)}">${esc(post.date)}</time></p><h3><a href="/articles/${esc(post.slug)}.html">${esc(post.title)}</a></h3><p>${esc(post.summary)}</p><a class="text-link" href="/articles/${esc(post.slug)}.html">Read the briefing <span aria-hidden="true">↗</span></a></div></article>`;
  };
  const shell = (title, description, url, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} | Haiyang Xu</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="https://haiyangxu.netlify.app${url}">${head}<link rel="stylesheet" href="/assets/journal.css"></head><body>${header(true)}${body}${footer}</body></html>`;
  await mkdir(path.join(out,'articles'), {recursive:true});
  for (const [position,post] of posts.entries()) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(post.date) || !/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/.test(post.slug) || seen.has(post.date) || slugs.has(post.slug) || !post.slug.startsWith(post.date+'-')) throw new Error('Invalid or duplicate journal date/slug');
    seen.add(post.date);
    slugs.add(post.slug);
    for (const item of post.items) if (new URL(item.source).protocol !== 'https:') throw new Error('Journal sources must use HTTPS');

    for (const media of [post.cover,...post.items.map(item=>item.image)].filter(Boolean)) {
      if ((media.license || media.licenseUrl) && (!media.license || !media.licenseUrl || new URL(media.licenseUrl).protocol !== 'https:')) throw new Error('Incomplete media licence for '+post.date);
      if (new URL(media.src).protocol !== 'https:' || new URL(media.source).protocol !== 'https:' || !media.credit || !media.alt || !Number.isInteger(media.width) || !Number.isInteger(media.height)) throw new Error('Images require HTTPS, attribution, alt text and integer dimensions');
    }
    const words = [post.title,post.summary,post.intro,post.takeaway,...post.items.flatMap(item=>[item.news,item.analysis,item.example || ''])].join(' ').split(/\s+/).length;
    const minutes = Math.max(1,Math.ceil(words/220));
    const toc = '<nav class="article-toc" aria-label="In this briefing"><h2>In this briefing</h2>'+post.items.map((item,i)=>'<a href="#story-'+(i+1)+'">'+esc(item.title)+'</a>').join('')+'<a class="toc-end" href="#takeaway">Today’s takeaway</a><a href="/ai.html">Browse the archive ↗</a></nav>';
    if (!post.cover && !post.items.some(item=>item.image) && !post.visual) throw new Error('Every briefing requires a source image or an editorial reading map: '+post.date);
    if (post.visual && (!post.visual.focus || !Array.isArray(post.visual.branches) || post.visual.branches.length !== post.items.length || post.visual.branches.some(branch=>!branch.label || !branch.detail))) throw new Error('Reading maps must explain every story: '+post.date);
    const map = post.visual ? '<figure class="reading-map" aria-labelledby="map-title"><figcaption><h2 id="map-title">Reading map</h2><p>Editorial guide to the linked stories</p></figcaption><div class="map-root">'+esc(post.visual.focus)+'</div><div class="map-branches">'+post.visual.branches.map((branch,i)=>'<a class="map-branch" href="#story-'+(i+1)+'"><span class="map-label">'+esc(branch.label)+'</span><span>'+esc(branch.detail)+'</span><span class="map-read">Read the story ↗</span></a>').join('')+'</div></figure>' : '';
    const cover = figure(post.cover,true)+map;
    const stories = post.items.map((item,i)=>'<section id="story-'+(i+1)+'"><header class="story-header"><p class="eyebrow">'+esc(item.date)+'</p><h2>'+esc(item.title)+'</h2></header><p>'+esc(item.news)+'</p>'+figure(item.image)+'<aside class="analysis-note"><h3>Why it matters</h3><p><strong>Analysis.</strong> '+esc(item.analysis)+'</p></aside>'+example(item)+'<p class="article-source">Original source · <a href="'+esc(item.source)+'">'+esc(item.sourceLabel)+'</a> ↗</p></section>').join('');
    const adjacent = (p, direction) => p ? '<a href="/articles/'+esc(p.slug)+'.html"><span>'+direction+' · '+esc(p.date)+'</span>'+esc(p.title)+'</a>' : '';
    const browse = '<nav class="adjacent" aria-label="More briefings">'+adjacent(posts[position+1],'← Older')+adjacent(posts[position-1],'Newer →')+'</nav>';
    const body = '<main id="main" class="article-page"><header class="mast"><canvas class="wave" aria-hidden="true"></canvas><div class="wrap article-heading'+(post.title.length>60?" extended":"")+'"><div class="reader-tools"><a class="text-link" href="/ai.html">'+icon("left")+' All briefings</a><button id="type-size" aria-pressed="false" aria-label="Larger text" title="Larger text" hidden>Aa</button><button id="share" class="text-link" hidden>'+icon("link")+' Copy link</button></div><div class="article-meta"><time datetime="'+esc(post.date)+'">'+esc(post.date)+'</time><span>'+minutes+' min read</span><span>'+post.items.length+' stories</span></div><h1>'+esc(post.title)+'</h1><p class="article-deck">'+esc(post.summary)+'</p></div></header><div class="wrap"><div class="byline"><p class="article-scope">'+esc(post.scope)+'</p><p>Haiyang Xu’s journal · AI-assisted research and writing.</p></div>'+cover+'<div class="article-layout">'+toc+'<div class="article-body"><p>'+esc(post.intro)+'</p>'+stories+'<aside class="article-takeaway" id="takeaway"><h2>Today’s takeaway</h2><p>'+esc(post.takeaway)+'</p></aside><a class="button primary" href="/ai.html">Explore the AI Journal</a></div></div>'+browse+'</div></main>';
    await writeFile(path.join(out,'articles',`${post.slug}.html`),shell(post.title,post.summary,`/articles/${post.slug}.html`,body));
  }
  const [first]=posts;
  const latestUrl = '/articles/'+first.slug+'.html';
  const announcement = '<a class="announcement" href="'+latestUrl+'"><strong>'+icon('pulse')+' AI Journal</strong><time datetime="'+first.date+'">'+first.date+'</time><b>'+esc(first.title)+'</b><span class="text-link">Read latest '+icon('right')+'</span></a>';
  const index = posts.map(({title,slug,date,summary,items})=>({title,url:'/articles/'+slug+'.html',date,keywords:[summary,...items.map(i=>i.title)].join(' ')}));
  await writeFile(path.join(out,'briefings.json'),JSON.stringify(index));
  const template = await readFile(path.join(root,'site/ai.html'),'utf8');
  await writeFile(path.join(out,'ai.html'),template.replace('{{head}}',head).replace('{{header}}',header(true)).replace('{{footer}}',footer).replace('{{latest}}',latestUrl).replace('{{search}}',icon('search')).replaceAll('{{arrow}}',icon('right')).replace('{{articles}}',posts.map(post=>card(post,true)).join('\n')));
  return { announcement, latest: posts.slice(0,1).map(post=>card(post)).join(''), urls:posts.map(post=>`https://haiyangxu.netlify.app/articles/${post.slug}.html`) };
}
