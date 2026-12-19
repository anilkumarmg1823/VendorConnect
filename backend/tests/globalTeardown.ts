import fs from 'node:fs';
import path from 'node:path';

export default async function globalTeardown() {
  const backendDir = path.resolve(__dirname, '..');
  const testUploadDir = path.join(backendDir, 'uploads-test');
  if (fs.existsSync(testUploadDir)) {
    fs.rmSync(testUploadDir, { recursive: true, force: true });
  }
}
