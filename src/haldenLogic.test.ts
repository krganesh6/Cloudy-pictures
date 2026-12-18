import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

function openCurve(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return 1 - Math.pow(1 - t, 4) + Math.sin(t * Math.PI) * t * 0.065;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function tearEnvelope(age: number, life: number): number {
  if (age < 0 || age >= life) return 0;
  const p = age / life;
  if (p < 0.07) {
    const g = p / 0.07;
    return 1 - Math.pow(1 - g, 3);
  }
  return 1 - smoothstep(0.07, 1.0, p);
}

test('openCurve starts at 0, overshoots slightly past 1, and settles at 1', () => {
  assert.equal(openCurve(0), 0);
  assert.equal(openCurve(1), 1);
  const peak = openCurve(0.72);
  assert.ok(peak > 1.01 && peak < 1.06, `expected slight overshoot, got ${peak}`);
});

test('tearEnvelope grows in over first 7% and heals smoothly to 0', () => {
  assert.equal(tearEnvelope(0, 2.8), 0);
  const atPeak = tearEnvelope(2.8 * 0.07, 2.8);
  assert.ok(Math.abs(atPeak - 1) < 0.001, `expected peak ~1 at 7%, got ${atPeak}`);
  const mid = tearEnvelope(2.8 * 0.5, 2.8);
  assert.ok(mid > 0.3 && mid < 0.7, `expected mid decay, got ${mid}`);
  assert.equal(tearEnvelope(2.8, 2.8), 0);
});

function hash32(a: number, b: number, c: number): number {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

test('hash32 is deterministic and normalized in [0, 1)', () => {
  const v1 = hash32(14, 22, 3);
  const v2 = hash32(14, 22, 3);
  const v3 = hash32(15, 22, 3);
  assert.equal(v1, v2);
  assert.notEqual(v1, v3);
  assert.ok(v1 >= 0 && v1 < 1);
});

test('the studio homepage has one heading, working section targets and three photo comparisons', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  assert.equal(html.match(/<h1\b/g)?.length, 1);
  const header = html.slice(html.indexOf('<header'), html.indexOf('</header>'));
  for (const id of ['features', 'distill', 'portfolio']) {
    assert.ok(header.includes('href="#' + id + '"'));
    assert.ok(html.includes('id="' + id + '"'));
  }
  assert.deepEqual(Array.from(header.matchAll(/data-print="(\w+)"/g), match => match[1]),
    ['lens', 'split', 'gallery']);
  assert.ok(header.includes('mailto:info@cloudypictures.com'));
});

test('index.html contains Cloudy Pictures brand, Before/After scanner pairs, portfolio gallery and lightbox', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  const requiredStrings = [
    'IBM+Plex+Mono',
    'Newsreader',
    'Cloudy Pictures',
    'info@cloudypictures.com',
    'CLOUDY PICTURES · BEFORE &amp; AFTER',
    'Shot in RAW.',
    'Finished by hand.',
    'Send Test Photos',
    'distillBefore',
    'distillAfter',
    'PHOTOSHOP_PAIRS',
    '/cloudypictures-assets/logo.png',
    '/cloudypictures-assets/slide/slide-1.jpg',
    '/cloudypictures-assets/before-1.jpeg',
    '/cloudypictures-assets/after-1.jpeg',
    '/cloudypictures-assets/before-2.jpeg',
    '/cloudypictures-assets/after-2.jpeg',
    '/cloudypictures-assets/generated/before-day-to-dusk.jpg',
    '/cloudypictures-assets/generated/before-virtual-staging.jpg',
    '/cloudypictures-assets/generated/before-object-removal.jpg',
    '/cloudypictures-assets/generated/before-flambient.jpg',
    '/cloudypictures-assets/generated/before-twilight-villa.jpg',
    '/cloudypictures-assets/portfolio/portfolio-6.jpg',
    'id="portfolio"',
    'id="lightbox"',
    'Day to Dusk,',
    '© 2026 Cloudy Pictures'
  ];
  for (const s of requiredStrings) {
    assert.ok(html.includes(s), `Missing required string or asset: ${s}`);
  }
});
