// VS Code can open a folder as "d:\" while Vitest resolves it as "D:\". Node then
// loads Vitest twice and every suite crashes, so normalise the drive letter first.
import { spawnSync } from 'node:child_process';

const cwd = process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase());
const args = ['node_modules/vitest/vitest.mjs', ...process.argv.slice(2)];
const { status } = spawnSync(process.execPath, args, { cwd, stdio: 'inherit' });
process.exit(status ?? 1);
