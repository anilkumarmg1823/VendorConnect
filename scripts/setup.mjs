import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const backendDir = path.join(rootDir, 'backend');
const frontendDir = path.join(rootDir, 'frontend');

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

function run(command, args, cwd, label) {
  console.log(`\n▶ ${label}`);
  const result = spawnSync(command, args, {
    cwd,
    stdio: 'inherit',
    shell: isWindows,
  });
  if (result.status !== 0) {
    console.error(`\n✖ Failed: ${label}`);
    process.exit(result.status ?? 1);
  }
}

function ensureEnvFile(dir, name) {
  const envPath = path.join(dir, '.env');
  const examplePath = path.join(dir, '.env.example');
  if (!fs.existsSync(envPath) && fs.existsSync(examplePath)) {
    fs.copyFileSync(examplePath, envPath);
    console.log(`✔ Created ${name}/.env from .env.example`);
  } else if (fs.existsSync(envPath)) {
    console.log(`ℹ ${name}/.env already exists — preserving existing configuration`);
  }
}

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`✔ Created directory ${path.relative(rootDir, dirPath)}`);
  }
}

console.log('====================================');
console.log('   VendorConnect Setup Utility');
console.log('====================================');

ensureEnvFile(backendDir, 'backend');
ensureEnvFile(frontendDir, 'frontend');
ensureDir(path.join(backendDir, 'uploads'));

run(npmCmd, ['install'], backendDir, 'Installing backend dependencies');
run(npmCmd, ['install'], frontendDir, 'Installing frontend dependencies');
run(npmCmd, ['run', 'prisma:generate'], backendDir, 'Generating Prisma Client');
run(npmCmd, ['run', 'prisma:deploy'], backendDir, 'Applying SQLite database migrations');
run(npmCmd, ['run', 'prisma:seed'], backendDir, 'Seeding database (idempotent)');

console.log('\n✅ VendorConnect setup completed successfully!');
console.log('   Start both servers with: npm run dev');
console.log('   Frontend: http://localhost:5173');
console.log('   Backend:  http://localhost:5000');
console.log('   Swagger:  http://localhost:5000/api-docs');
