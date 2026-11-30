#!/usr/bin/env node
/** Install the exact, already bundled WebLLM browser module. No npm install,
 * package lifecycle scripts, transitive downloads or browser CDN fallback.
 * The npm tarball and both extracted files must match the committed digests.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rename, rm } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const lock = JSON.parse(await readFile(new URL('./local-ai-runtime.lock.json', import.meta.url), 'utf8'));
const destination = new URL('../vendor/', import.meta.url);
const MAX_ARCHIVE_BYTES = 32 * 1024 * 1024;
const digest = (data, algorithm = 'sha256', encoding = 'hex') => createHash(algorithm).update(data).digest(encoding);

export function extractRuntime(archive, manifest = lock) {
  if (`sha512-${digest(archive, 'sha512', 'base64')}` !== manifest.integrity) throw new Error('Runtime archive integrity mismatch.');
  const tar = gunzipSync(archive, { maxOutputLength: MAX_ARCHIVE_BYTES });
  const selected = new Map();
  for (let offset = 0; offset + 512 <= tar.length;) {
    const header = tar.subarray(offset, offset + 512);
    if (header.every((byte) => byte === 0)) break;
    const text = (start, end) => header.subarray(start, end).toString('utf8').replace(/\0.*$/s, '').trim();
    const size = parseInt(text(124, 136), 8);
    const checksum = parseInt(text(148, 156), 8);
    let actualChecksum = 0;
    for (let i = 0; i < 512; i++) actualChecksum += i >= 148 && i < 156 ? 32 : header[i];
    if (checksum !== actualChecksum || !Number.isSafeInteger(size) || size < 0 || offset + 512 + size > tar.length) throw new Error('Invalid runtime archive.');
    const name = [text(345, 500), text(0, 100)].filter(Boolean).join('/');
    const entry = manifest.files.find((file) => file.source === name);
    if (entry) {
      if (selected.has(name) || ![0, 48].includes(header[156])) throw new Error('Invalid runtime file entry.');
      const bytes = tar.subarray(offset + 512, offset + 512 + size);
      if (bytes.length !== entry.bytes || digest(bytes) !== entry.sha256) throw new Error(`Runtime file integrity mismatch: ${name}`);
      selected.set(name, bytes);
    }
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  if (selected.size !== manifest.files.length) throw new Error('Runtime archive is incomplete.');
  return manifest.files.map((file) => ({ ...file, data: selected.get(file.source) }));
}

export async function verifyRuntime(directory = destination) {
  for (const file of lock.files) {
    const bytes = await readFile(new URL(file.destination, directory));
    if (bytes.length !== file.bytes || digest(bytes) !== file.sha256) throw new Error(`Local runtime mismatch: ${file.destination}`);
  }
  return true;
}

async function main() {
  if (process.argv.includes('--check')) {
    await verifyRuntime();
    console.log(`Verified local WebLLM ${lock.version}: bundle and licence match the committed digests.`);
    return;
  }
  try {
    await verifyRuntime();
    console.log(`Local WebLLM ${lock.version} is already installed and verified.`);
    return;
  } catch { /* Missing or altered assets are replaced only with verified bytes. */ }
  const response = await fetch(lock.tarball, { signal: AbortSignal.timeout(120000), redirect: 'error' });
  if (!response.ok) throw new Error(`Runtime download failed: HTTP ${response.status}`);
  const chunks = [];
  let length = 0;
  for await (const chunk of response.body) {
    length += chunk.length;
    if (length > MAX_ARCHIVE_BYTES) throw new Error('Runtime download exceeds size limit.');
    chunks.push(chunk);
  }
  const files = extractRuntime(Buffer.concat(chunks));
  await mkdir(destination, { recursive: true });
  for (const file of files) {
    const target = new URL(file.destination, destination);
    const temp = new URL(`${file.destination}.tmp-${process.pid}`, destination);
    try {
      await writeFile(temp, file.data);
      await rename(temp, target);
    } finally { await rm(temp, { force: true }); }
  }
  await verifyRuntime();
  console.log(`Installed and verified local WebLLM ${lock.version}. Model weights are downloaded separately by the browser.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
