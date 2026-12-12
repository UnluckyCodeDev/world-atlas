import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createTerrainNoise } from './terrain.mjs';

const TILE_SIZE = 256;

// Map height to a color palette
function getColor(height) {
  if (height < 0.35) return { r: 10, g: 40, b: 100 };      // Deep Ocean
  if (height < 0.40) return { r: 30, g: 80, b: 150 };      // Shallow Ocean
  if (height < 0.43) return { r: 210, g: 200, b: 150 };    // Beach
  if (height < 0.60) return { r: 60, g: 150, b: 60 };      // Grass
  if (height < 0.75) return { r: 30, g: 100, b: 40 };      // Forest
  if (height < 0.90) return { r: 120, g: 120, b: 120 };    // Mountain
  return { r: 255, g: 255, b: 255 };                       // Snow
}

export async function generateRegionTiles(regionId, seed) {
  const noise = createTerrainNoise(seed);
  const distTiles = resolve(process.cwd(), 'dist', 'tiles', regionId);
  
  console.log(`🏔️  Generating terrain for region: ${regionId}`);

  const zoom = 1;
  const maxGrid = Math.pow(2, zoom);

  for (let tx = 0; tx < maxGrid; tx++) {
    for (let ty = 0; ty < maxGrid; ty++) {
      const dir = resolve(distTiles, `${zoom}`, `${tx}`);
      mkdirSync(dir, { recursive: true });
      const filepath = resolve(dir, `${ty}.webp`);

      // We build a raw RGB pixel buffer for the 256x256 tile
      const buffer = Buffer.alloc(TILE_SIZE * TILE_SIZE * 3);
      
      for (let px = 0; px < TILE_SIZE; px++) {
        for (let py = 0; py < TILE_SIZE; py++) {
          // Global coordinates (so tiles line up seamlessly)
          const globalX = (tx * TILE_SIZE) + px;
          const globalY = (ty * TILE_SIZE) + py;
          
          // Get height from noise
          const height = noise(globalX, globalY, 0.005);
          const color = getColor(height);
          
          // Write RGB to buffer
          const idx = (py * TILE_SIZE + px) * 3;
          buffer[idx] = color.r;
          buffer[idx + 1] = color.g;
          buffer[idx + 2] = color.b;
        }
      }

      await sharp(buffer, {
        raw: { width: TILE_SIZE, height: TILE_SIZE, channels: 3 }
      })
      .webp({ quality: 80 })
      .toFile(filepath);
    }
  }
}