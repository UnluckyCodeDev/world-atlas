import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createTerrainNoise } from './terrain.mjs';
import { createRng } from './rng.mjs';

// Simple name generation pools
const prefixes = ['Ael', 'Bryn', 'Cald', 'Dun', 'Eld', 'Frost', 'Glim', 'Hol', 'Ith', 'Jad', 'Kor', 'Lum', 'Mor', 'Nyx', 'Oak', 'Pyr', 'Quin', 'Rav', 'Syl', 'Thorn', 'Umber', 'Val', 'Wyn', 'Xan', 'Yar', 'Zeph'];
const suffixes = ['vale', 'wood', 'ford', 'shire', 'helm', 'gard', 'fell', 'moor', 'reach', 'keep', 'hold', 'haven', 'spire', 'burg', 'dale', 'crest', 'march', 'field', 'gate', 'rock'];
const cultures = ['High Elven', 'Nordic', 'Desert Nomad', 'Deep Dwarven', 'Coastal', 'Imperial', 'Tribal Orcish'];

function getName(rng) {
    const p = prefixes[Math.floor(rng() * prefixes.length)];
    const s = suffixes[Math.floor(rng() * suffixes.length)];
    return p + s;
}

export async function generateRegionGIS(regionId, seed) {
    console.log(`📜 Generating GIS & Lore for region: ${regionId}...`);
    const noise = createTerrainNoise(seed);
    const rng = createRng(seed + '-gis');
    
    const distData = resolve(process.cwd(), 'dist', 'data', 'regions', regionId);
    mkdirSync(distData, { recursive: true });

    const towns = [];
    const townCount = 60; // 60 towns per region

    // 1. Find suitable land for towns
    let attempts = 0;
    while (towns.length < townCount && attempts < 1000) {
        attempts++;
        // Pick a random spot on the 256x256 map
        const tx = Math.floor(rng() * 256);
        const ty = Math.floor(rng() * 256);
        
        // Evaluate terrain height
        const height = noise(tx * 4, ty * 4, 0.005); // Scale to match tile gen

        // Towns only spawn on land (0.45 to 0.85)
        if (height > 0.45 && height < 0.85) {
            // Prevent towns from spawning too close to each other
            const tooClose = towns.some(t => Math.hypot(t.x - tx, t.y - ty) < 15);
            if (tooClose) continue;

            const townId = `town-${towns.length + 1}`;
            const name = getName(rng);
            
            // Generate deep lore
            const pop = Math.floor(rng() * 50000) + 1000;
            const culture = cultures[Math.floor(rng() * cultures.length)];
            const loreLength = Math.floor(rng() * 5) + 5; // 5-10 paragraphs
            let lore = `<h2>The History of ${name}</h2>`;
            for (let i = 0; i < loreLength; i++) {
                lore += `<p>In the year ${1000 + Math.floor(rng() * 500)}, the settlement of ${name} was founded by the ${culture} people. `;
                lore += `The region is known for its ${['iron mines', 'fertile soil', 'ancient ruins', 'mystical leylines', 'shipbuilding', 'textile trade'][Math.floor(rng() * 6)]}. `;
                lore += `During the Great War, the town ${['was razed to the ground', 'held out against a siege', 'switched allegiances', 'prospered from weapons trading'][Math.floor(rng() * 4)]}. `;
                lore += `Today, it stands as a beacon of ${['hope', 'industry', 'magic', 'the old ways'][Math.floor(rng() * 4)]}.</p>`;
            }

            // Save the town JSON
            const townData = {
                id: townId,
                name: name,
                x: tx,
                y: ty,
                population: pop,
                culture: culture,
                lore: lore
            };
            writeFileSync(resolve(distData, `${townId}.json`), JSON.stringify(townData, null, 2));
            towns.push(townData);
        }
    }

    console.log(`  ✅ Placed ${towns.length} towns with lore.`);
    return towns;
}