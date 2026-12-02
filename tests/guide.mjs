import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
const root = new URL('../_site', import.meta.url).pathname, OUT = process.env.OUT;
const types = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.woff2':'font/woff2', '.png':'image/png', '.webp':'image/webp', '.json':'application/json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }).listen(8765);
const b = await chromium.launch(); const errs = [];
const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) process.exitCode = 1; };
for (const [nome, vp] of [['desk', { width: 1280, height: 900 }], ['tel', { width: 390, height: 844 }]]) {
  const p = await b.newPage({ viewport: vp }); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('http://localhost:8765/guide/cartelle-editoriali/');
  await p.fill('#calcola-testo', 'a'.repeat(1799) + ' ' + '\n' + 'ciao mondo');
  const r = await p.$$eval('[data-r]', els => Object.fromEntries(els.map(e => [e.dataset.r, e.textContent])));
  if (nome === 'desk') { console.log(JSON.stringify(r)); ok(r.battute === '1810' && r.parole === '3' && r.c1800 === '1' && r.senza === '1808', 'calcolatore'); }
  const sw = await p.evaluate(() => document.documentElement.scrollWidth); ok(sw <= vp.width, nome + ' niente scorrimento orizzontale (' + sw + ')');
  await p.click('.faq summary'); ok(await p.$eval('.faq details', d => d.open), nome + ' faq si apre');
  await p.screenshot({ path: OUT + '/guida-' + nome + '.png', fullPage: true });
  await p.goto('http://localhost:8765/guide/impaginare-manoscritto/'); await p.screenshot({ path: OUT + '/guida2-' + nome + '.png', fullPage: true });
  await p.goto('http://localhost:8765/guide/'); await p.screenshot({ path: OUT + '/guide-' + nome + '.png' });
  const elenco = '/guide/invio-manoscritti-editori-italiani/';
  ok(await p.locator('.archivio > li:first-child > a').getAttribute('href') === elenco, nome + ' elenco in cima alle guide');
  await p.locator('.archivio > li:first-child > a').click();
  const righe = p.locator('.editori-riga');
  ok(await righe.count() === 30 && await p.locator('.editori-riga a[href^="https:"]').count() >= 30, nome + ' editori e link ufficiali');
  const marchi = await righe.evaluateAll(righe => righe.map(riga => riga.querySelector('.editori-logo img[alt=""][loading="lazy"]')?.getAttribute('src')));
  ok(marchi.length === 30 && new Set(marchi).size === 30 && marchi.every(src => src?.startsWith('/assets/editori/')),
    nome + ' un marchio locale per editore');
  if (nome === 'desk') ok(marchi.every(src => src && fs.existsSync(path.join(root, src))), 'tutti i marchi nella build');
  ok(await p.locator('main .foglio').count() === 0 && await p.evaluate(() => document.documentElement.scrollWidth) <= vp.width,
    nome + ' elenco su fondo del sito senza scorrimento orizzontale');
  ok((await p.locator('.editori-testa strong').textContent()).includes('20 editori con invii aperti'), nome + ' riepilogo invii aperti');
  await p.locator('#stato-editori').selectOption('aperti');
  ok(await p.locator('.editori-riga:visible').count() === 20 && await p.locator('#finestre').isHidden(),
    nome + ' filtro invii aperti');
  await p.locator('#genere-editori').selectOption('romance');
  ok((await p.locator('.editori-riga:visible h3').allTextContents()).join(', ') === 'Triskell Edizioni, Delos Digital',
    nome + ' filtri romance e invii aperti combinati');
  ok(await p.locator('#narrativa').isHidden() && await p.locator('a[href="#narrativa"]').isHidden(), nome + ' gruppi vuoti nascosti');
  await p.locator('#stato-editori').selectOption('finestre');
  ok(await p.getByRole('status').textContent() === 'Nessun editore con questi filtri', nome + ' messaggio filtri senza risultati');
  await p.getByRole('button', { name: 'Azzera filtri' }).click();
  ok(await p.locator('.editori-riga:visible').count() === 30, nome + ' reset filtro');
  ok(await p.locator('#genere-editori').evaluate(e => document.activeElement === e), nome + ' focus dopo reset');
  await p.screenshot({ path: OUT + '/editori-' + nome + '.png' });
  await p.close();
}
const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:8765/scrivi/'); await p.evaluate(() => window.EffingeScrivi.pronto);
const btn = p.locator('[data-comando="cartella"]'); ok((await btn.getAttribute('aria-label')) === 'Cartella da 2000 battute', 'scrivi parte da 2000');
await p.locator('.scrivi-editor').fill('x'.repeat(95));
const s1 = await p.textContent('.scrivi-stato'); await btn.click(); const s2 = await p.textContent('.scrivi-stato');
console.log(s1, '|', s2); ok((await btn.getAttribute('aria-label')) === 'Cartella da 1800 battute' && s1.includes('0,0 cartelle') && s2.includes('0,1 cartelle'), 'scrivi passa a 1800');
await p.reload(); await p.evaluate(() => window.EffingeScrivi.pronto); ok((await btn.locator('[data-battute-cartella]').textContent()) === '1800', 'preferenza ricordata');
ok(errs.length === 0, 'nessun errore ' + errs.join(' / '));
await b.close(); srv.close();
