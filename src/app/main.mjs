const canvas = document.getElementById('map-canvas');
const ctx = canvas.getContext('2d');
const coordsDisplay = document.getElementById('coords');
const regionSelect = document.getElementById('region-select');
const svgContainer = document.getElementById('svg-container');
const lorePanel = document.getElementById('lore-panel');
const loreContent = document.getElementById('lore-content');
const closeLoreBtn = document.getElementById('close-lore');

const TILE_SIZE = 256;
const MAX_ZOOM = 3;

let currentRegion = null;
let camera = { x: TILE_SIZE / 2, y: TILE_SIZE / 2, zoom: 1 };
let isDragging = false;
let lastMouse = { x: 0, y: 0 };
const tileCache = new Map();

function clamp(val, min, max) { return Math.max(min, Math.min(max, val)); }

async function init() {
    const res = await fetch('./data/manifest.json');
    const worldData = await res.json();

    worldData.regions.forEach(region => {
        const opt = document.createElement('option');
        opt.value = region.id;
        opt.textContent = region.name;
        regionSelect.appendChild(opt);
    });

    regionSelect.addEventListener('change', (e) => switchRegion(e.target.value));

    const hash = window.location.hash.replace('#/region/', '');
    const initialRegionId = hash || worldData.regions[0].id;
    regionSelect.value = initialRegionId;
    
    await switchRegion(initialRegionId);
    resize();
}

async function switchRegion(regionId) {
    currentRegion = regionId;
    window.location.hash = `#/region/${regionId}`;
    tileCache.clear();
    camera = { x: TILE_SIZE / 2, y: TILE_SIZE / 2, zoom: 1 };
    lorePanel.classList.remove('open'); // Close lore panel on switch

    // Load SVG Borders
    try {
        const svgRes = await fetch(`./data/regions/${regionId}/borders.svg`);
        if (svgRes.ok) {
            svgContainer.innerHTML = await svgRes.text();
            attachTownEvents();
        } else {
            svgContainer.innerHTML = '';
        }
    } catch (e) {
        svgContainer.innerHTML = '';
    }

    render();
}

function attachTownEvents() {
    const markers = svgContainer.querySelectorAll('.town-marker');
    markers.forEach(marker => {
        marker.addEventListener('click', async (e) => {
            e.stopPropagation();
            const townId = marker.getAttribute('data-id');
            const res = await fetch(`./data/regions/${currentRegion}/${townId}.json`);
            const data = await res.json();
            
            loreContent.innerHTML = `
                <h2>${data.name}</h2>
                <p><strong>Population:</strong> ${data.population.toLocaleString()}</p>
                <p><strong>Culture:</strong> ${data.culture}</p>
                <hr style="border-color: #444; margin: 20px 0;">
                ${data.lore}
            `;
            lorePanel.classList.add('open');
        });
    });
}

closeLoreBtn.addEventListener('click', () => {
    lorePanel.classList.remove('open');
});

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    render();
}
window.addEventListener('resize', resize);

canvas.addEventListener('mousedown', (e) => {
    isDragging = true;
    lastMouse = { x: e.clientX, y: e.clientY };
    canvas.style.cursor = 'grabbing';
});

window.addEventListener('mouseup', () => {
    isDragging = false;
    canvas.style.cursor = 'grab';
});

window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastMouse.x;
    const dy = e.clientY - lastMouse.y;
    
    const worldScale = TILE_SIZE / (TILE_SIZE * Math.pow(2, camera.zoom));
    camera.x = clamp(camera.x - dx * worldScale, 0, TILE_SIZE);
    camera.y = clamp(camera.y - dy * worldScale, 0, TILE_SIZE);
    
    lastMouse = { x: e.clientX, y: e.clientY };
    render();
});

canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.2 : 0.8;
    camera.zoom = clamp(camera.zoom + Math.log2(zoomFactor), 0, MAX_ZOOM);
    render();
}, { passive: false });

function render() {
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const currentZ = Math.max(0, Math.min(Math.floor(camera.zoom), MAX_ZOOM));
    const zScale = Math.pow(2, currentZ);
    const screenTileSize = TILE_SIZE * Math.pow(2, camera.zoom - currentZ);
    
    const scale = Math.pow(2, camera.zoom);
    const offsetX = canvas.width / 2 - (camera.x * scale);
    const offsetY = canvas.height / 2 - (camera.y * scale);

    // Apply transform to SVG container
    svgContainer.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${scale})`;
    // Adjust SVG viewBox to map 1:1 with canvas world coords (256x256)
    svgContainer.style.width = '256px';
    svgContainer.style.height = '256px';

    const startX = Math.floor((camera.x * zScale) / TILE_SIZE) - 2;
    const endX = Math.ceil((camera.x * zScale) / TILE_SIZE) + 2;
    const startY = Math.floor((camera.y * zScale) / TILE_SIZE) - 2;
    const endY = Math.ceil((camera.y * zScale) / TILE_SIZE) + 2;
    
    const maxGrid = zScale;

    for (let tx = startX; tx <= endX; tx++) {
        for (let ty = startY; ty <= endY; ty++) {
            if (tx < 0 || ty < 0 || tx >= maxGrid || ty >= maxGrid) continue;

            const worldX = tx * (TILE_SIZE / zScale);
            const worldY = ty * (TILE_SIZE / zScale);
            
            const screenX = (worldX * scale) + offsetX;
            const screenY = (worldY * scale) + offsetY;

            const key = `${currentZ}_${tx}_${ty}`;
            if (!tileCache.has(key)) {
                const img = new Image();
                img.src = `./tiles/${currentRegion}/${currentZ}/${tx}/${ty}.webp`;
                tileCache.set(key, img);
                img.onload = () => render();
            }
            const img = tileCache.get(key);
            if (img.complete && img.naturalWidth > 0) {
                ctx.drawImage(img, screenX, screenY, screenTileSize, screenTileSize);
            }
        }
    }

    coordsDisplay.textContent = `Zoom: ${camera.zoom.toFixed(2)} (LOD: ${currentZ}) | X: ${camera.x.toFixed(0)}, Y: ${camera.y.toFixed(0)}`;
}

init();