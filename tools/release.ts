// Release discipline (PLAYBOOK 3.4, D5).
//   node --import tsx tools/release.ts status          where DEV and main stand
//   node --import tsx tools/release.ts dev             audit + build + sim smoke, then push DEV. After every commit.
//   node --import tsx tools/release.ts promote         dry run
//   node --import tsx tools/release.ts promote --yes   audit + build + sim + mutation test, then fast-forward main.
//                                                      Only when the designer asks.
import { execSync, spawnSync } from 'node:child_process';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const sh = (cmd: string) => execSync(cmd, { cwd: ROOT, encoding: 'utf8' }).trim();
const tryRun = (cmd: string) => spawnSync(cmd, { cwd: ROOT, shell: true, stdio: 'inherit' }).status === 0;
const hasRemote = () => sh('git remote').split('\n').includes('origin');

function gate(steps: [string, string][]): void {
  for (const [label, cmd] of steps) {
    console.log(`\n== ${label}`);
    if (!tryRun(cmd)) {
      console.log(`release: ${label} failed; nothing pushed.`);
      process.exit(1);
    }
  }
}

function requireCleanDev(): void {
  if (sh('git rev-parse --abbrev-ref HEAD') !== 'DEV') {
    console.log('release: switch to DEV first.');
    process.exit(1);
  }
  if (sh('git status --porcelain')) {
    console.log('release: commit your changes first.');
    process.exit(1);
  }
}

const QUICK: [string, string][] = [
  ['audit', 'npm run -s audit'],
  ['type check', 'npm run -s typecheck'],
  ['build', 'npm run -s build'],
  ['simulator smoke', 'npm run -s sim -- --hours 1 --seeds 2'],
];

const [cmd, flag] = process.argv.slice(2);
switch (cmd) {
  case 'status': {
    console.log(`branch: ${sh('git rev-parse --abbrev-ref HEAD')}`);
    for (const b of ['DEV', 'main']) {
      const exists = spawnSync('git', ['rev-parse', '--verify', '-q', b], { cwd: ROOT }).status === 0;
      console.log(`${b.padEnd(4)}: ${exists ? sh(`git log -1 --format="%h %s" ${b}`) : '(none)'}`);
    }
    console.log(`remote: ${hasRemote() ? sh('git remote get-url origin') : 'none yet (pushes are skipped)'}`);
    break;
  }
  case 'dev': {
    requireCleanDev();
    gate(QUICK);
    if (hasRemote()) gate([['push DEV', 'git push origin DEV']]);
    else console.log('\nrelease: no remote yet; DEV passed every quick gate but was not pushed.');
    break;
  }
  case 'promote': {
    requireCleanDev();
    if (spawnSync('git', ['merge-base', '--is-ancestor', 'main', 'DEV'], { cwd: ROOT }).status !== 0) {
      console.log('release: main is not an ancestor of DEV; a fast-forward is impossible. Stop and ask.');
      process.exit(1);
    }
    const pending = sh('git log --oneline main..DEV');
    console.log(pending ? `commits that would be released:\n${pending}` : 'main is already at DEV.');
    if (flag !== '--yes') {
      console.log('\ndry run. Run with --yes, and only when the designer asks.');
      break;
    }
    gate([...QUICK, ['mutation test', 'npm run -s mutate']]);
    gate([['fast-forward main', 'git fetch . DEV:main']]);
    if (hasRemote()) gate([['push main', 'RELEASE_PROMOTE=1 git push origin main']]);
    else console.log('\nrelease: main fast-forwarded locally; no remote yet, so not pushed.');
    break;
  }
  default:
    console.log('usage: release.ts status | dev | promote [--yes]');
    process.exit(1);
}
