import { cpSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const dist = resolve(root, 'dist');

console.log('🏗️  Building World Atlas...');
mkdirSync(dist, { recursive: true });

// For now, just copy the src directory to dist
cpSync(resolve(root, 'src'), dist, { recursive: true });

console.log('✅ Build complete. Output in dist/');