import { cpSync, mkdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { generateRegionTiles } from './tiles.mjs';

const root = process.cwd();
const dist = resolve(root, 'dist');

console.log('🏗️  Building World Atlas...');

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

// 1. Copy client files
cpSync(resolve(root, 'src'), dist, { recursive: true });

// 2. Read world data
const worldData = JSON.parse(readFileSync(resolve(root, 'content/world.json'), 'utf-8'));
mkdirSync(resolve(dist, 'data'), { recursive: true });

// 3. Generate regions
for (const region of worldData.regions) {
    // CRITICAL: You must use 'await' here!
    await generateRegionTiles(region.id, region.seed);
}

// 4. Write the manifest
writeFileSync(
    resolve(dist, 'data', 'manifest.json'), 
    JSON.stringify(worldData, null, 2)
);
console.log(`📦 Generated manifest for ${worldData.regions.length} regions.`);

console.log('✅ Build complete. Output in dist/');