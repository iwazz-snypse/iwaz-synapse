import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const [, , script, ...scriptArguments] = process.argv;
if (!script) {
  console.error('실행할 Python 스크립트를 지정해 주세요.');
  process.exit(1);
}

const bundledPython = join(homedir(), '.cache', 'codex-runtimes', 'codex-primary-runtime', 'dependencies', 'python', 'python.exe');
const candidates = [process.env.WIKI_PYTHON, bundledPython, 'python', 'py'].filter(Boolean);
for (const executable of candidates) {
  if (executable.includes('\\') && !existsSync(executable)) continue;
  const result = spawnSync(executable, [script, ...scriptArguments], { stdio: 'inherit', shell: false });
  if (result.error?.code === 'ENOENT') continue;
  process.exit(result.status ?? 1);
}

console.error('Python 실행 파일을 찾을 수 없습니다. WIKI_PYTHON 환경변수에 Python 경로를 지정해 주세요.');
process.exit(1);
