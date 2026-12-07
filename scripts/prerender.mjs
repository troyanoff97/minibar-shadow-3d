// Bundle server JSX with the same Vite base and transforms as the client.
import { build } from 'vite';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const out = await mkdtemp(join(process.cwd(), '.prerender-'));
try {
  await build({ build: { ssr: 'src/prerender.tsx', outDir: out, copyPublicDir: false }, logLevel: 'warn' });
  const { render } = await import(pathToFileURL(join(out, 'prerender.js')));
  const app = render();
  for (const text of [
    'Выездной бар в Алматы',
    'Light Gravity',
    'Vienna Lager',
    'Частые вопросы',
    'Подготовить запрос',
  ])
    assert.ok(app.includes(text));
  assert.match(app, /<input(?=[^>]*type="tel")(?=[^>]*name="phone")(?=[^>]*\brequired\b)[^>]*>/);
  assert.match(app, /<form\b[^>]*method="post"[^>]*>[\s\S]*?<fieldset\b[^>]*\bdisabled\b/);
  assert.equal((app.match(/<h1\b/g) ?? []).length, 1);
  const file = 'dist/index.html';
  const html = await readFile(file, 'utf8');
  assert.ok(html.includes('<div id="root"></div>'));
  await writeFile(
    file,
    html.replace('<div id="root"></div>', () => '<div id="root">' + app + '</div>'),
  );
} finally {
  await rm(out, { recursive: true, force: true });
}
