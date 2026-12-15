import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRng } from './rng.mjs';

export function generateRegionSVG(regionId, seed, towns) {
    console.log(`🎨 Generating SVG Borders for region: ${regionId}...`);
    const rng = createRng(seed + '-svg');

    let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" style="position:absolute; top:0; left:0; width:100%; height:100%; pointer-events:none;">`;
    
    // Group towns into 3-5 kingdoms using random assignment
    const kingdoms = 4;
    const colors = ['rgba(255,0,0,0.2)', 'rgba(0,0,255,0.2)', 'rgba(0,255,0,0.2)', 'rgba(255,255,0,0.2)'];
    
    // Draw a blob around each town (simplified border)
    towns.forEach((town, i) => {
        const kIndex = i % kingdoms;
        const color = colors[kIndex];
        
        // Generate a jagged border polygon
        let path = `M ${town.x} ${town.y} `;
        const points = 6;
        const radius = 15 + (rng() * 10);
        
        for (let p = 0; p < points; p++) {
            const angle = (p / points) * Math.PI * 2;
            const r = radius + (rng() * 5 - 2.5);
            const px = town.x + Math.cos(angle) * r;
            const py = town.y + Math.sin(angle) * r;
            path += `L ${px} ${py} `;
        }
        path += 'Z';

        svg += `<path d="${path}" fill="${color}" stroke="rgba(0,0,0,0.5)" stroke-width="0.5" />`;
    });

    svg += `</svg>`;

    // Add clickable town markers
    towns.forEach(town => {
        svg += `<circle class="town-marker" data-id="${town.id}" data-name="${town.name}" cx="${town.x}" cy="${town.y}" r="1" fill="#fff" stroke="#000" stroke-width="0.2" />`;
    });
    
    const distData = resolve(process.cwd(), 'dist', 'data', 'regions', regionId);
    writeFileSync(resolve(distData, 'borders.svg'), svg);
    console.log(`  ✅ Saved borders.svg`);
}