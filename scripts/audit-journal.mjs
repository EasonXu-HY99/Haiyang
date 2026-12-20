import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const firstEdition = '2026-09-29';
const imageRequiredFrom = '2026-12-20';
const day = 86400000;

function validDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;
}

function linkKey(value) {
  const url = URL.parse(value);
  if (!url || url.protocol !== 'https:') return null;
  url.hash = '';
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_|fbclid$|gclid$)/i.test(key)) url.searchParams.delete(key);
  }
  return url.href.replace(/\/$/, '');
}

// Singapore has a fixed UTC+8 offset. Its 20:00 publication boundary is noon UTC.
export function auditJournal(posts, now = new Date()) {
  const dueThrough = new Date(now.getTime() - 12 * 3600000).toISOString().slice(0, 10);
  const dates = new Set(), slugs = new Set(), sources = new Map(), pictures = new Map();
  const errors = [], missing = [], mapOnly = [], repeatedSources = [];
  let images = 0, examples = 0;
  for (const post of posts) {
    const { date, slug, items } = post;
    if (!validDate(date) || !/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/.test(slug) ||
        !slug.startsWith(date + '-')) errors.push('Invalid date or slug ' + slug);
    if (dates.has(date)) errors.push('Duplicate date ' + date);
    if (slugs.has(slug)) errors.push('Duplicate slug ' + slug);
    dates.add(date);
    slugs.add(slug);
    const media = [post.cover, ...items.map(item => item.image)].filter(Boolean);
    images += media.length;
    if (!media.length) {
      if (date >= imageRequiredFrom || !post.visual) errors.push('Missing source image ' + date);
      else mapOnly.push(date);
    }
    for (const image of media) {
      const key = linkKey(image.src);
      if (!key || !linkKey(image.source) ||
          ![image.credit, image.alt, image.caption].every(s => typeof s === 'string' && s.trim()) ||
          ![image.width, image.height].every(n => Number.isInteger(n) && n > 0))
        errors.push('Invalid image URL, attribution, description or dimensions ' + date);
      if ((image.license || image.licenseUrl) && (!image.license?.trim() || !linkKey(image.licenseUrl)))
        errors.push('Incomplete image licence ' + date);
      if (key && pictures.has(key)) errors.push('Repeated image ' + date + ' (also on ' + pictures.get(key) + ')');
      else if (key) pictures.set(key, date);
    }
    const count = items.filter(item => typeof item.example === 'string' && item.example.trim()).length;
    examples += count;
    if (!count) errors.push('Missing practical example ' + date);
    for (const item of items) {
      const key = linkKey(item.source);
      if (!key) errors.push('Invalid HTTPS source ' + date);
      else if (sources.has(key)) repeatedSources.push([sources.get(key), date, key]);
      else sources.set(key, date);
    }
  }
  for (let time = Date.parse(firstEdition); time <= Date.parse(dueThrough); time += day) {
    const date = new Date(time).toISOString().slice(0, 10);
    if (!dates.has(date)) missing.push(date);
  }
  return { dueThrough, missing, errors, repeatedSources, mapOnly, articles: posts.length, images, examples };
}

if (resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) {
  const file = new URL('../site/journal.json', import.meta.url);
  const posts = JSON.parse(await readFile(file, 'utf8'));
  const audit = auditJournal(posts);
  console.log(JSON.stringify(audit, null, 2));
  // A delayed edition must not prevent publishing other verified dates.
  if (audit.errors.length || (process.argv.includes('--strict') && audit.missing.length)) process.exitCode = 1;
}
