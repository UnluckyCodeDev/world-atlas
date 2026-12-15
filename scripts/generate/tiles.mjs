import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createTerrainNoise } from './terrain.mjs';

const TILE_SIZE = 256;
const MAX_ZOOM = 5; 

export async function generateRegionTiles(regionId, seed) {
  const noise = createTerrainNoise(seed);
  const distTiles = resolve(process.cwd(), 'dist', 'tiles', regionId);
  
  console.log(`🏔️  Generating textured terrain for region: ${regionId}...`);

  for (let z = 0; z <= MAX_ZOOM; z++) {
    const gridSize = Math.pow(2, z);
    const noiseScale = 0.005 / Math.pow(2, z); 

    for (let tx = 0; tx < gridSize; tx++) {
      for (let ty = 0; ty < gridSize; ty++) {
        const dir = resolve(distTiles, `${z}`, `${tx}`);
        mkdirSync(dir, { recursive: true });
        const filepath = resolve(dir, `${ty}.webp`);

        // Build a raw RGBA buffer to allow for subtle color variations
        const buffer = Buffer.alloc(TILE_SIZE * TILE_SIZE * 3);
        
        for (let px = 0; px < TILE_SIZE; px++) {
          for (let py = 0; py < TILE_SIZE; py++) {
            const globalX = (tx * TILE_SIZE) + px;
            const globalY = (ty * TILE_SIZE) + py;
            
            // 1. Domain Warping: Distort the coordinates using a second layer of noise
            const warpX = globalX + noise(globalX, globalY, noiseScale * 4) * 40;
            const warpY = globalY + noise(globalX + 100, globalY - 100, noiseScale * 4) * 40;
            
            // 2. Get Height from the warped coordinates
            let height = noise(warpX, warpY, noiseScale);

            // Add a tiny bit of high-frequency noise for texture (grain)
            const grain = (noise(globalX * 10, globalY * 10, 1.0) - 0.5) * 0.05;
            height = Math.max(0, Math.min(1, height + grain));

            // 3. Determine Color based on Height
            let r, g, b;
            if (height < 0.35) { // Deep Ocean
              const depth = height / 0.35;
              r = 10 + (depth * 10); g = 30 + (depth * 40); b = 80 + (depth * 50);
            } else if (height < 0.42) { // Shallow Ocean / Coast
              r = 40; g = 110; b = 160;
            } else if (height < 0.45) { // Beach
              r = 210; g = 200; b = 150;
            } else if (height < 0.65) { // Grass
              const grassVar = (height - 0.45) * 100;
              r = 50 + grassVar; g = 120 + grassVar; b = 50;
            } else if (height < 0.80) { // Forest
              r = 30; g = 90; b = 40;
            } else if (height < 0.90) { // Mountain
              r = 100 + grain * 100; g = 100 + grain * 100; b = 100 + grain * 100;
            } else { // Snow
              r = 240; g = 245; b = 255;
            }
            
            const idx = (py * TILE_SIZE + px) * 3;
            buffer[idx] = Math.floor(r);
            buffer[idx + 1] = Math.floor(g);
            buffer[idx + 2] = Math.floor(b);
          }
        }

        await sharp(buffer, { raw: { width: TILE_SIZE, height: TILE_SIZE, channels: 3 } })
          .webp({ quality: 80 })
          .toFile(filepath);
      }
    }
  }
}