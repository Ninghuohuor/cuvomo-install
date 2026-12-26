#!/usr/bin/env node
// No dependency installation, shell evaluation or direct edits to private Codex settings.
import {execFileSync} from 'node:child_process';
import {
  readFileSync,
  lstatSync,
  mkdirSync,
  writeFileSync,
  unlinkSync,
  readdirSync,
  renameSync,
} from 'node:fs';
import {join, delimiter} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const endpoint = 'https://cuvomo.com/mcp',
  name = 'cuvomo-http';
const source = fileURLToPath(new URL('./cuvomo/', import.meta.url));
const dst = '.agents/skills/cuvomo';
const env = {
  ...process.env,
  PATH: process.env.PATH.split(delimiter)
    .filter((p) => p && !/(^|[\\/])node_modules[\\/]\.bin/i.test(p))
    .join(delimiter),
};
const cli = (...args) =>
  execFileSync('codex', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    env,
    timeout: 30000,
  });
const stat = (p) => lstatSync(p, {throwIfNoEntry: false});
const fail = (msg) => {
  throw new Error(msg);
};
const hash = (b) => createHash('sha256').update(b).digest('hex');
const list = () => {
  try {
    return JSON.parse(cli('mcp', 'list', '--json'));
  } catch {
    fail(
      'Codex CLI unavailable. Check codex mcp list in your project terminal. See https://cuvomo.com/docs#mcp-setup',
    );
  }
};
function current() {
  const rows = list();
  const named = rows.find((s) => s.name === name);
  if (named && named.transport?.url !== endpoint)
    fail('cuvomo-http already points elsewhere. No settings overwritten.');
  const found = named || rows.find((s) => s.transport?.url === endpoint);
  if (found?.enabled === false)
    fail('The existing connection is disabled. Enable it in Codex first.');
  return found;
}
function install() {
  const found = current();
  const dirs = [
    '.agents',
    '.agents/skills',
    dst,
    ...readdirSync(source)
      .filter((x) => stat(join(source, x)).isDirectory())
      .map((x) => join(dst, x)),
  ];
  for (const d of dirs)
    if (stat(d) && !stat(d).isDirectory()) fail('Not a regular directory: ' + d);
  const files = ['SKILL.md', 'scripts/offline-npm.mjs', 'react/Favorite.jsx', 'react/Confirm.jsx'];
  const todo = [];
  for (const file of files) {
    const path = join(dst, file),
      data = readFileSync(join(source, file));
    if (stat(path)) {
      if (!stat(path).isFile()) fail('Not a regular file: ' + path);
      const old = readFileSync(path);
      if (old.equals(data)) continue;
      if (
        file !== 'SKILL.md' ||
        hash(old) !== '9b71d6ce6e9fd85d6c5d31d72b5e5b9c4277c080a51b024a38d27fd88c3024a3'
      )
        fail('Custom Skill preserved. Review ' + path + ' before installing.');
      todo.push({path, data, old});
    } else todo.push({path, data});
  }
  for (const dir of dirs) if (!stat(dir)) mkdirSync(dir);
  const created = [];
  try {
    for (const {path, data, old} of todo) {
      if (old) continue;
      writeFileSync(path, data, {flag: 'wx'});
      created.push(path);
    }
    if (!found) cli('mcp', 'add', name, '--url', endpoint);
    const connected = current();
    if (!connected) fail('No active MCP configuration found.');
    for (const {path, data, old} of todo)
      if (old) {
        if (!readFileSync(path).equals(old)) fail('Skill changed during setup. Review ' + path);
        const tmp = path + '.' + process.pid + '.tmp';
        writeFileSync(tmp, data, {flag: 'wx'});
        created.push(tmp);
        renameSync(tmp, path);
      }
    console.log('Skill ready:', dst + '/SKILL.md');
    console.log('MCP configured:', connected.name, endpoint);
  } catch {
    for (const path of created) if (stat(path)?.isFile()) unlinkSync(path);
    fail(
      'Setup incomplete. Check codex mcp list and permissions. Retry from the project terminal. https://cuvomo.com/docs#mcp',
    );
  }
}
async function verify() {
  const post = async (id, method, params) => {
    const r = await fetch(endpoint, {
      method: 'POST',
      redirect: 'error',
      headers: {'Content-Type': 'application/json', Accept: 'application/json, text/event-stream'},
      body: JSON.stringify({jsonrpc: '2.0', id, method, params}),
      signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) fail('HTTP ' + r.status);
    const {result} = await r.json();
    if (!result || result.isError) fail('MCP verification failed');
    return result;
  };
  await post(1, 'initialize', {
    protocolVersion: '2025-03-26',
    capabilities: {},
    clientInfo: {name: 'cuvomo-setup', version: '1.0.0'},
  });
  const tools = (await post(2, 'tools/list', {})).tools.map((x) => x.name);
  if (
    !['get_example', 'search_examples', 'recommend_components', 'get_install_plan'].every((t) =>
      tools.includes(t),
    )
  )
    fail('Tools missing');
  console.log(
    'Public endpoint verified: 4 tools. Start a new Codex chat. 新开会话，试试「用 Cuvomo 查找一个免费组件并说明版本」。',
  );
}
try {
  install();
  try {
    await verify();
  } catch (e) {
    console.error(
      'Configured, public check failed (' + e.message + '). Check the network and retry later.',
    );
    process.exitCode = 2;
  }
} catch (e) {
  console.error(e.code || e.message);
  process.exitCode = 1;
}
