import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRng } from './rng.mjs';

export async function generateRegionTiles(regionId, seed) {
  const rng = createRng(seed);
  const distTiles = resolve(process.cwd(), 'dist', 'tiles', regionId);

  // Pick a random base color for this region
  const r = Math.floor(rng() * 255);
  const g = Math.floor(rng() * 255);
  const b = Math.floor(rng() * 255);
  
  console.log(`🌍 Generating tiles for region: ${regionId} (Color: rgb(${r},${g},${b}))`);

  // We will generate zoom level 1 (which is a 2x2 grid of tiles)
  const zoom = 1;
  const maxGrid = Math.pow(2, zoom);

  for (let x = 0; x < maxGrid; x++) {
    for (let y = 0; y < maxGrid; y++) {
      // Ensure directory exists: dist/tiles/region/zoom/x/
      const dir = resolve(distTiles, `${zoom}`, `${x}`);
      mkdirSync(dir, { recursive: true });

      const filepath = resolve(dir, `${y}.webp`);

      // Create a 256x256 image using sharp
      // We add a little bit of noise to the color based on x/y so tiles look distinct
      const noise = (x + y) * 20;
      
      await sharp({
        create: {
          width: 256,
          height: 256,
          channels: 3,
          background: { 
            r: Math.min(255, r + noise), 
            g: Math.min(255, g + noise), 
            b: Math.min(255, b + noise) 
          }
        }
      })
      .webp({ quality: 80 })
      .toFile(filepath);
    }
  }
}