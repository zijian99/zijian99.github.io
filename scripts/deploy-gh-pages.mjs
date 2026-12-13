import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
if (!fs.existsSync(distDir)) {
  console.error('Missing dist/ folder. Run "npm run build" first.');
  process.exit(1);
}

const runGit = (args, cwd = rootDir, allowFailure = false) => {
  try {
    return execFileSync('git', args, { cwd, stdio: 'pipe', encoding: 'utf8' }).trim();
  } catch (err) {
    if (allowFailure) {
      return null;
    }
    throw err;
  }
};

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gh-pages-deploy-'));

try {
  const remoteExists = runGit(['ls-remote', '--heads', 'origin', 'gh-pages'], rootDir, true);
  if (remoteExists) {
    runGit(['fetch', 'origin', 'gh-pages:gh-pages']);
    runGit(['worktree', 'add', tempDir, 'gh-pages']);
  } else {
    runGit(['worktree', 'add', '--detach', tempDir]);
    runGit(['checkout', '--orphan', 'gh-pages'], tempDir);
    runGit(['rm', '-rf', '.'], tempDir, true);
  }

  for (const entry of fs.readdirSync(tempDir)) {
    if (entry === '.git') continue;
    fs.rmSync(path.join(tempDir, entry), { recursive: true, force: true });
  }

  fs.cpSync(distDir, tempDir, { recursive: true });
  fs.writeFileSync(path.join(tempDir, '.nojekyll'), '');

  runGit(['add', '-A'], tempDir);
  const status = runGit(['status', '--porcelain'], tempDir);
  if (!status) {
    console.log('No site changes to deploy.');
  } else {
    runGit(['commit', '-m', 'Deploy portfolio build to GitHub Pages'], tempDir);
    runGit(['push', '-u', 'origin', 'gh-pages'], tempDir);
    console.log('Deployed dist/ to origin/gh-pages.');
  }
} finally {
  runGit(['worktree', 'remove', '--force', tempDir], rootDir, true);
  fs.rmSync(tempDir, { recursive: true, force: true });
}
