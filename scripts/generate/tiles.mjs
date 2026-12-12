import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createTerrainNoise } from './terrain.mjs';

const TILE_SIZE = 256;
const MAX_ZOOM = 4; // 0, 1, 2, 3, 4

function getColor(height) {
  if (height < 0.35) return { r: 10, g: 40, b: 100 };
  if (height < 0.40) return { r: 30, g: 80, b: 150 };
  if (height < 0.43) return { r: 210, g: 200, b: 150 };
  if (height < 0.60) return { r: 60, g: 150, b: 60 };
  if (height < 0.75) return { r: 30, g: 100, b: 40 };
  if (height < 0.90) return { r: 120, g: 120, b: 120 };
  return { r: 255, g: 255, b: 255 };
}

export async function generateRegionTiles(regionId, seed, maxZoom) {
  const noise = createTerrainNoise(seed);
  const distTiles = resolve(process.cwd(), 'dist', 'tiles', regionId);
  
  console.log(`🏔️  Generating terrain for region: ${regionId} across Zooms 0-${MAX_ZOOM}...`);

  for (let z = 0; z <= maxZoom; z++) {
    const gridSize = Math.pow(2, z);
    // Scale noise down as we zoom in, so terrain features stay the same size visually
    const noiseScale = 0.005 / Math.pow(2, z); 

    for (let tx = 0; tx < gridSize; tx++) {
      for (let ty = 0; ty < gridSize; ty++) {
        const dir = resolve(distTiles, `${z}`, `${tx}`);
        mkdirSync(dir, { recursive: true });
        const filepath = resolve(dir, `${ty}.webp`);

        const buffer = Buffer.alloc(TILE_SIZE * TILE_SIZE * 3);
        
        for (let px = 0; px < TILE_SIZE; px++) {
          for (let py = 0; py < TILE_SIZE; py++) {
            // Global coordinates at this specific zoom level
            const globalX = (tx * TILE_SIZE) + px;
            const globalY = (ty * TILE_SIZE) + py;
            
            // Get height from noise
            const height = noise(globalX, globalY, noiseScale);
            const color = getColor(height);
            
            const idx = (py * TILE_SIZE + px) * 3;
            buffer[idx] = color.r;
            buffer[idx + 1] = color.g;
            buffer[idx + 2] = color.b;
          }
        }

        await sharp(buffer, { raw: { width: TILE_SIZE, height: TILE_SIZE, channels: 3 } })
          .webp({ quality: 80 })
          .toFile(filepath);
      }
    }
    console.log(`  ✅ Finished Zoom ${z} (${gridSize * gridSize} tiles)`);
  }
}