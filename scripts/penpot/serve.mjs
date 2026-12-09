#!/usr/bin/env node
/**
 * Serves the Penpot plugin (plugin/) and the captured screens (PENPOT_OUT, under /out/) on
 * http://localhost:4410, with CORS so penpot.app can load the plugin. Local only: it listens on 127.0.0.1.
 *
 *   PENPOT_OUT=… node scripts/penpot/serve.mjs   then, in Penpot: Plugins → http://localhost:4410/manifest.json
 */
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(process.env.PENPOT_OUT ?? path.join(here, '../../workspace/penpot-out'));
const PORT = Number(process.env.PORT ?? 4410);
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
};

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);
  const rel = decodeURIComponent(url.pathname);
  if (process.env.PENPOT_LOG) console.log(new Date().toISOString().slice(11, 19), req.method, rel);
  const file = rel.startsWith('/out/')
    ? path.join(OUT, rel.slice(5))
    : path.join(here, 'plugin', rel === '/' ? 'ui.html' : rel.slice(1));
  const root = rel.startsWith('/out/') ? OUT : path.join(here, 'plugin');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  // penpot.app is a public site: Chrome asks a local server first (Private Network Access).
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.writeHead(204).end();
    return;
  }
  // The plugin's log, mirrored to this terminal.
  if (req.method === 'POST' && rel === '/log') {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    console.log(`[plugin] ${Buffer.concat(chunks).toString('utf8').slice(0, 4000)}`);
    res.writeHead(204).end();
    return;
  }
  // The plugin sends back the boards it exported (PNG), for the side-by-side check.
  if (req.method === 'POST' && rel.startsWith('/save/')) {
    const name = path.basename(rel.slice(6));
    if (!/^[\w.-]+\.png$/.test(name)) {
      res.writeHead(400).end();
      return;
    }
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    await mkdir(path.join(OUT, 'penpot'), { recursive: true });
    await writeFile(path.join(OUT, 'penpot', name), Buffer.concat(chunks));
    res.writeHead(201).end('saved');
    return;
  }
  if (!file.startsWith(root)) {
    res.writeHead(403).end();
    return;
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
}).listen(PORT, '127.0.0.1', () =>
  console.log(`penpot plugin on http://localhost:${PORT}/manifest.json, data from ${OUT}`),
);
