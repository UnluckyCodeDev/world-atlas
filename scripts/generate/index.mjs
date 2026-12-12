import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { generateRegionTiles } from './tiles.mjs';

const root = process.cwd();
const dist = resolve(root, 'dist');

console.log('🏗️  Building World Atlas...');

// Clean out the old dist folder so we don't get stale files
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

// 1. Copy client files
cpSync(resolve(root, 'src'), dist, { recursive: true });

// 2. Generate Map Tiles
// We use a hardcoded seed for now
await generateRegionTiles('aurora-basin', 'world-atlas-v1');

console.log('✅ Build complete. Output in dist/');