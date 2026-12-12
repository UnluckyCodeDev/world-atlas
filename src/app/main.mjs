const canvas = document.getElementById('map-canvas');
const ctx = canvas.getContext('2d');
const coordsDisplay = document.getElementById('coords');
const regionSelect = document.getElementById('region-select');

const TILE_SIZE = 256;
let MAX_ZOOM = 4;

let currentRegion = null;
let camera = { x: TILE_SIZE / 2, y: TILE_SIZE / 2, zoom: 1 };
let isDragging = false;
let lastMouse = { x: 0, y: 0 };
const tileCache = new Map();

async function init() {
    // 1. Fetch manifest
    const res = await fetch('./data/manifest.json');
    const worldData = await res.json();

    // 2. Populate dropdown
    worldData.regions.forEach(region => {
        const opt = document.createElement('option');
        opt.value = region.id;
        opt.textContent = region.name;
        regionSelect.appendChild(opt);
    });

    // 3. Handle region change
    regionSelect.addEventListener('change', (e) => {
        switchRegion(e.target.value);
    });

    // 4. Load initial region from URL hash or default
    const hash = window.location.hash.replace('#/region/', '');
    const initialRegionId = hash || worldData.regions[0].id;
    regionSelect.value = initialRegionId;
    switchRegion(initialRegionId);

    resize();
}

function switchRegion(regionId) {
    currentRegion = regionId;
    window.location.hash = `#/region/${regionId}`;
    tileCache.clear();
    camera = { x: TILE_SIZE / 2, y: TILE_SIZE / 2, zoom: 1 }; // Reset camera
    render();
}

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
    
    // Divide by zoom to make panning speed feel consistent
    const worldScale = TILE_SIZE / (TILE_SIZE * Math.pow(2, camera.zoom));
    camera.x -= dx * worldScale;
    camera.y -= dy * worldScale;
    
    lastMouse = { x: e.clientX, y: e.clientY };
    render();
});

canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    
    // Zoom towards the center of the screen
    const zoomFactor = e.deltaY < 0 ? 1.2 : 0.8;
    camera.zoom = Math.max(0, Math.min(camera.zoom + Math.log2(zoomFactor), MAX_ZOOM));
    render();
}, { passive: false });

function getTileURL(z, x, y) {
    return `./tiles/${currentRegion}/${z}/${x}/${y}.webp`;
}

function drawTile(z, tx, ty, screenX, screenY, screenSize) {
    // Calculate pixel coordinates on the screen
    const key = `${z}_${tx}_${ty}`;
    
    if (!tileCache.has(key)) {
        const img = new Image();
        img.src = getTileURL(z, tx, ty);
        tileCache.set(key, img);
        img.onload = () => render();
        // If tile doesn't exist, fail silently (it's outside the world boundary)
        img.onerror = () => { img.complete = true; }; 
    }
    
    const img = tileCache.get(key);
    if (img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, screenX, screenY, screenSize, screenSize);
    }
}

function render() {
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Determine the current integer zoom level based on camera zoom
    const currentZ = Math.max(0, Math.min(Math.floor(camera.zoom), MAX_ZOOM));
    const zScale = Math.pow(2, currentZ);
    
    // Size of one tile on screen
    const screenTileSize = TILE_SIZE * Math.pow(2, camera.zoom - currentZ);
    
    // World coordinates to screen mapping
    const worldToScreenX = (wx) => (wx * Math.pow(2, camera.zoom)) - (camera.x * Math.pow(2, camera.zoom)) + canvas.width / 2;
    const worldToScreenY = (wy) => (wy * Math.pow(2, camera.zoom)) - (camera.y * Math.pow(2, camera.zoom)) + canvas.height / 2;

    // Calculate which tiles are visible
    const startX = Math.floor((camera.x * zScale) / TILE_SIZE) - 2;
    const endX = Math.ceil((camera.x * zScale) / TILE_SIZE) + 2;
    const startY = Math.floor((camera.y * zScale) / TILE_SIZE) - 2;
    const endY = Math.ceil((camera.y * zScale) / TILE_SIZE) + 2;
    
    const maxGrid = zScale;

    for (let tx = startX; tx <= endX; tx++) {
        for (let ty = startY; ty <= endY; ty++) {
            // Bounds check
            if (tx < 0 || ty < 0 || tx >= maxGrid || ty >= maxGrid) continue;

            // Calculate screen position based on world coordinates
            const worldX = tx * (TILE_SIZE / zScale);
            const worldY = ty * (TILE_SIZE / zScale);
            
            const screenX = worldToScreenX(worldX);
            const screenY = worldToScreenY(worldY);

            drawTile(currentZ, tx, ty, screenX, screenY, screenTileSize);
        }
    }

    coordsDisplay.textContent = `Zoom: ${camera.zoom.toFixed(2)} (LOD: ${currentZ}) | X: ${camera.x.toFixed(0)}, Y: ${camera.y.toFixed(0)}`;
}

init();