#!/usr/bin/env node
// Regenerates assets/content/*.json from the question bank in the LicenseReady hub repo.
// This repo stands alone: the generated JSON is committed, so builds (incl. EAS cloud) never need the hub.
//
//   npm run content                 # drafts allowed
//   npm run content -- --release    # fails unless every shipped question is reviewer-approved
//
// Finds the hub via LR_HUB_DIR, else assumes this repo is cloned inside it (<hub>/ios).

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const hub = process.env.LR_HUB_DIR ? resolve(process.env.LR_HUB_DIR) : resolve(repo, '..');
const build = join(hub, 'content', 'scripts', 'build.mjs');

if (!existsSync(build)) {
  console.error(
    `Content build not found at ${build}.\n` +
      'Clone the LicenseReady hub repo and either put this repo inside it as ios/, ' +
      'or set LR_HUB_DIR to the hub checkout.',
  );
  process.exit(1);
}

const run = spawnSync(process.execPath, [build, ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, LR_IOS_DIR: repo, LR_WEB_DIR: '' }, // only touch this repo
});
process.exit(run.status ?? 1);
