import { execFile } from 'child_process';
import { promisify } from 'util';
import { config } from '@/lib/config';

const run = promisify(execFile);

export class CommitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CommitError';
  }
}

// Simple mutex: every call waits for the previous one to finish.
let chain: Promise<unknown> = Promise.resolve();

function git(args: string[]) {
  return run('git', args, { cwd: config.data_path });
}

async function doCommit(message: string): Promise<void> {
  try {
    await git(['add', '-A']);
    const { stdout } = await git(['status', '--porcelain']);
    if (!stdout.trim()) return;
    await git(['commit', '-m', message]);
  } catch (e) {
    throw new CommitError((e as Error).message);
  }

  if (process.env.JOHRI_GIT_PUSH !== '1') return;
  try {
    await git(['push']);
  } catch {
    try {
      await git(['pull', '--rebase']);
      await git(['push']);
    } catch (e) {
      // A conflicting rebase would leave the repo mid-rebase and block later saves.
      await git(['rebase', '--abort']).catch(() => undefined);
      console.error('[johri] git push failed; commit stays local:', (e as Error).message);
    }
  }
}

// Commit (and optionally push) all changes in the data directory.
// No-op unless JOHRI_GIT_COMMIT=1.
export async function commitData(message: string): Promise<void> {
  if (process.env.JOHRI_GIT_COMMIT !== '1') return;
  const result = chain.then(() => doCommit(message));
  chain = result.catch(() => undefined);
  return result;
}
