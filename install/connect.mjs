#!/usr/bin/env node
// No shell commands, dependencies, credential reads, or edits to client approvals.
import {homedir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {lstatSync, mkdirSync, readFileSync, writeFileSync, renameSync, unlinkSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const endpoint = 'https://cuvomo.com/mcp',
  server = 'cuvomo-http';
const target = process.argv[2],
  home = homedir(),
  dsh = resolve(process.env.DSH_HOME || join(home, '.dsh'));
const clients = new Map([
  ['cursor', ['.cursor/mcp.json', '.cursor/skills']],
  ['claude-code', ['.mcp.json', '.claude/skills']],
  ['workbuddy', [join(home, '.workbuddy', '.mcp.json'), join(home, '.workbuddy', 'skills')]],
  ['deepseek', [join(dsh, 'cordis.patch.yml'), '.dsh/skills']],
]);
const stat = (p) => lstatSync(p, {throwIfNoEntry: false});
function stop(message) {
  throw new Error(message);
}
function inspect(path) {
  for (let d = dirname(path); d !== dirname(d); d = dirname(d)) {
    const s = stat(d);
    if (s && !s.isDirectory()) stop('Check directory or symbolic link: ' + d);
  }
  const s = stat(path);
  if (!s) return;
  if (!s.isFile() || s.nlink !== 1) stop('Expected an ordinary file: ' + path);
  return readFileSync(path);
}
function object(x) {
  return x && typeof x === 'object' && !Array.isArray(x);
}
function merge(raw) {
  let cfg;
  try {
    cfg = raw ? JSON.parse(raw) : {};
  } catch {
    stop('Existing MCP file is not strict JSON. Merge manually.');
  }
  if (!object(cfg)) stop('Unsupported MCP settings.');
  if (cfg.mcpServers === undefined) cfg.mcpServers = {};
  const entries = cfg.mcpServers;
  if (!object(entries)) stop('Invalid mcpServers section.');
  if (Object.hasOwn(entries, server) && entries[server]?.url !== endpoint)
    stop('cuvomo-http points elsewhere. No changes made.');
  const same = Object.entries(entries).find(([, v]) => v?.url === endpoint);
  if (same) {
    if (same[1].disabled || same[1].enabled === false || cfg.disabledMcpServers?.includes(same[0]))
      stop('Existing server disabled. Enable in client settings.');
    return;
  }
  if (cfg.disabledMcpServers?.includes(server))
    stop('Cuvomo is disabled. Enable it in client settings first.');
  entries[server] = target === 'cursor' ? {url: endpoint} : {type: 'http', url: endpoint};
  return JSON.stringify(cfg, null, 2) + '\n';
}
function patch(raw) {
  const row =
    "- insert:\n    - id: cuvomo-http\n      name: '@deepseek-ai/dsh-mcp-client'\n      config:\n        serverName: cuvomo\n        transport: streamable-http\n        url: " +
    endpoint +
    '\n';
  const original = raw?.toString('utf8') || '';
  if (original.includes(row)) return;
  // Never parse, execute, or reserialize custom Cordis tags.
  const body = original.replace(/^\s*#.*$/gm, '').trim();
  if (
    /cuvomo/i.test(body) ||
    (body && !/^\[\s*\]$/.test(body) && (!/^-\s/.test(body) || /^(?:---|\.\.\.)/m.test(body)))
  )
    stop('Keep the existing DSH patch. Merge the entry manually in the selected DSH home.');
  return (
    (/^\[\s*\]$/.test(body) ? original.replace(/^\s*\[\s*\]\s*$/m, '') : original) + '\n' + row
  );
}
function install() {
  const entry = clients.get(target);
  if (!entry || process.argv.length !== 3)
    stop('Choose cursor, claude-code, workbuddy or deepseek.');
  const [cfg, root] = entry;
  const original = inspect(cfg);
  const change = target === 'deepseek' ? patch(original) : merge(original);
  const files = [];
  for (const name of [
    'SKILL.md',
    'scripts/offline-npm.mjs',
    'react/Favorite.jsx',
    'react/Confirm.jsx',
  ]) {
    const path = join(root, 'cuvomo', name);
    const data = readFileSync(fileURLToPath(new URL('./cuvomo/' + name, import.meta.url)));
    const current = inspect(path);
    if (current && !data.equals(current)) stop('Custom Skill preserved. Review ' + path);
    if (!current) files.push([path, data]);
  }
  const made = [];
  try {
    for (const [path, data] of files) {
      mkdirSync(dirname(path), {recursive: true});
      writeFileSync(path, data, {flag: 'wx', mode: 0o600});
      made.push(path);
    }
    if (change) {
      mkdirSync(dirname(cfg), {recursive: true});
      if (!original) writeFileSync(cfg, change, {flag: 'wx', mode: 0o600});
      else {
        const tmp = cfg + '.' + randomUUID() + '.tmp';
        writeFileSync(tmp, change, {flag: 'wx', mode: 0o600});
        made.push(tmp);
        if (!inspect(cfg)?.equals(original)) stop('Configuration changed. Retry setup.');
        renameSync(tmp, cfg);
      }
    }
  } catch (e) {
    for (const path of made.reverse())
      try {
        unlinkSync(path);
      } catch {}
    throw e;
  }
  console.log('Skill:', join(root, 'cuvomo', 'SKILL.md'));
  console.log('MCP:', change ? 'configured' : 'reused', cfg, endpoint);
  console.log(
    'Restart the client and approve Cuvomo if prompted. 新会话中用 Cuvomo 搜索收藏按钮并读取版本。',
  );
}
async function check() {
  const r = await fetch(endpoint, {
    method: 'POST',
    redirect: 'error',
    headers: {'Content-Type': 'application/json', Accept: 'application/json, text/event-stream'},
    body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'tools/list', params: {}}),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) stop('HTTP ' + r.status);
  const names = (await r.json()).result.tools.map((t) => t.name);
  if (
    !['search_examples', 'get_example', 'recommend_components', 'get_install_plan'].every((x) =>
      names.includes(x),
    )
  )
    stop('Unexpected tools');
  console.log('Public endpoint OK. This does not confirm client authorization.');
}
try {
  install();
  try {
    await check();
  } catch (e) {
    console.error('Configured. Endpoint check failed. Verify network and retry later.', e.message);
    process.exitCode = 2;
  }
} catch (e) {
  console.error(e.code || e.message);
  process.exitCode = 1;
}
