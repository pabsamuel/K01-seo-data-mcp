import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import worker from '../billing/worker.mjs';
test('production Worker ignores execution context as clock argument',async()=>{const r=await worker.fetch(new Request('https://example.com/healthz'),{}, {waitUntil(){}});assert.equal((await r.json()).mode,'preview');});
test('six published pages have responsive viewport, language, working local CSS',async()=>{for(const name of ['','docs','support','privacy','eula','refunds']){const html=await readFile('site/'+(name?name+'/':'')+'index.html','utf8');assert.match(html,/<html lang="en">/);assert.match(html,/width=device-width/);assert.match(html,/href="\/style.css"/);assert.match(html,/<h1>/);}const home=await readFile('site/index.html','utf8');assert.match(home,/npm package is not yet published/);assert.match(home,/data-plan="starter" hidden/);assert.match(home,/data-plan="pro" hidden/);});

test('support page title and description answer the provider-error question first (20 Nov 2026)',async()=>{const html=await readFile('site/support/index.html','utf8');const title=/<title>([^<]*)<\/title>/.exec(html)[1];const desc=/<meta name="description" content="([^"]*)"/.exec(html)[1];assert.match(title,/^SEO Data MCP help/);assert.ok(title.length<=60);assert.ok(desc.length<=155);assert.match(desc,/SEO Data MCP/);assert.match(html,/<h1>Get setup help\.<\/h1><p>Provider error in <a href="\/">SEO Data MCP<\/a>\?/);});

test('search discovery agrees across the preview, setup, and support pages', async () => {
  const origin = 'https://seo-data.atesensoftware.com';
  const routes = ['/', '/docs/', '/support/'];
  const pages = await Promise.all(routes.map((route) => readFile(`site${route}index.html`, 'utf8')));
  const sitemap = await readFile('site/sitemap.xml', 'utf8');
  const robots = await readFile('site/robots.txt', 'utf8');

  const canonicals = pages.map((html) => /<link rel="canonical" href="([^"]+)">/.exec(html)[1]);
  assert.deepEqual(canonicals, routes.map((route) => origin + route));
  assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]), canonicals);
  assert.ok(robots.includes(`Sitemap: ${origin}/sitemap.xml`));
  const descriptions = pages.map((html) => /<meta name="description" content="([^"]+)">/.exec(html)[1]);
  assert.equal(new Set(descriptions).size, routes.length);

  const data = JSON.parse(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/.exec(pages[0])[1]);
  assert.equal(data['@type'], 'SoftwareApplication');
  assert.equal(data.url, canonicals[0]);
  assert.match(data.softwareRequirements, /Developer preview/);
  assert.equal(data.offers, undefined);

  const previewCommand = 'npx -y --package C:/path/pabsamuel-seo-data-mcp-0.1.0.tgz seo-data-mcp --help';
  assert.ok(pages[0].includes(`<pre>${previewCommand}</pre>`));
  assert.ok(pages[1].includes(`<code>${previewCommand}</code>`));

  const llms = await readFile('site/llms.txt', 'utf8');
  assert.match(llms, /^# SEO Data MCP/);
  assert.match(llms, /Developer preview/);
  assert.match(llms, /checkout (is )?not open yet/i);
  for (const route of routes) assert.ok(llms.includes(origin + route), route);
  assert.ok(!/FOUNDING40/i.test(llms));
});
