// Local npm only. The archive and its expected digest come from get_install_plan.
import {readFileSync, realpathSync, existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
const [file, digest] = process.argv.slice(2);
assert(/^\.\/vendor\/cuvomo-[a-z0-9-]+-\d+\.\d+\.\d+\.tgz$/.test(file));
assert.equal(realpathSync(file), resolve(realpathSync('.'), file));
assert.equal(
  createHash('sha256').update(readFileSync(file)).digest('hex'),
  digest,
  'Checksum mismatch',
);
assert(
  existsSync('package-lock.json') &&
    !['yarn.lock', 'pnpm-lock.yaml', 'bun.lock', 'bun.lockb', 'npm-shrinkwrap.json'].some(
      existsSync,
    ),
  'Use the project package manager',
);
const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
const [, slug, version] = file.match(/cuvomo-(.+)-(\d+\.\d+\.\d+)\.tgz$/);
const prior = lock.packages?.['node_modules/@cuvomo/' + slug];
assert(!prior || prior.version === version, 'Review existing package first');
execFileSync('npm', ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', file], {
  stdio: 'inherit',
});
