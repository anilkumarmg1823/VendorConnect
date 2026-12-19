import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export default async function globalSetup() {
  const backendDir = path.resolve(__dirname, '..');
  const testDbPath = path.join(backendDir, 'prisma', 'test.db');

  // Remove stale test DB so every test suite starts cleanly from migrations + seed
  for (const suffix of ['', '-journal', '-wal', '-shm']) {
    const file = `${testDbPath}${suffix}`;
    if (fs.existsSync(file)) {
      fs.unlinkSync(file);
    }
  }

  const testEnv = {
    ...process.env,
    NODE_ENV: 'test',
    DATABASE_URL: 'file:./test.db',
    JWT_SECRET: 'vendorconnect_jest_test_secret_key_2026',
  };

  execSync('npx prisma migrate deploy', {
    cwd: backendDir,
    env: testEnv,
    stdio: 'pipe',
  });

  execSync('npx tsx prisma/seed.ts', {
    cwd: backendDir,
    env: testEnv,
    stdio: 'pipe',
  });
}
