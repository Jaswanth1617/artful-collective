import { spawn } from 'node:child_process';
import http from 'node:http';

function isFlaskRunning() {
  return new Promise((resolve) => {
    const req = http.get('http://127.0.0.1:5000/api/health', (res) => {
      res.resume();
      resolve(res.statusCode < 500);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

const children = [];

function shutdown(code = 0) {
  for (const child of children) {
    if (!child.killed) {
      child.kill();
    }
  }
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

const flaskAlreadyUp = await isFlaskRunning();
if (!flaskAlreadyUp) {
  const flask = spawn('python', ['-m', 'backend.app'], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  flask.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`[dev] Flask backend exited with code ${code}`);
    }
  });
  children.push(flask);
} else {
  console.log('[dev] Flask backend already running on http://127.0.0.1:5000');
}

const vite = spawn('npx', ['vite'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
vite.on('exit', (code) => shutdown(code ?? 0));
children.push(vite);
