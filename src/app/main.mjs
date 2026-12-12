const canvas = document.getElementById('map-canvas');
const ctx = canvas.getContext('2d');
const coordsDisplay = document.getElementById('coords');

const REGION_ID = 'aurora-basin';
const ZOOM = 1; // Only Zoom 1 exists right now
const TILE_SIZE = 256;
const MAP_SIZE = TILE_SIZE * Math.pow(2, ZOOM);

// Camera State
let camera = {
    x: MAP_SIZE / 2, // Center X
    y: MAP_SIZE / 2, // Center Y
    zoom: 1          // UI Zoom (not map zoom level)
};

// Interaction State
let isDragging = false;
let lastMouse = { x: 0, y: 0 };

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    render();
}
window.addEventListener('resize', resize);

// --- Input Handling ---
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
    
    // Move camera inversely to mouse
    camera.x -= dx / camera.zoom;
    camera.y -= dy / camera.zoom;
    
    lastMouse = { x: e.clientX, y: e.clientY };
    render();
});

canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    
    // Clamp UI zoom so we don't zoom into oblivion
    camera.zoom = Math.max(0.5, Math.min(camera.zoom * zoomFactor, 5));
    render();
}, { passive: false });

// --- Rendering ---
const tileCache = new Map();

function loadTile(x, y) {
    const key = `${x}_${y}`;
    if (tileCache.has(key)) return tileCache.get(key);
    const img = new Image();
    img.src = `./tiles/${REGION_ID}/${ZOOM}/${x}/${y}.webp`;
    tileCache.set(key, img);
    img.onload = () => render();
    return img;
}

function render() {
    ctx.fillStyle = '#111'; // Background
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    
    // Move origin to center of screen
    ctx.translate(canvas.width / 2, canvas.height / 2);
    
    // Apply camera zoom and offset
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    // Draw all 4 tiles
    for (let tx = 0; tx < 2; tx++) {
        for (let ty = 0; ty < 2; ty++) {
            const img = loadTile(tx, ty);
            if (img.complete) {
                ctx.drawImage(
                    img, 
                    tx * TILE_SIZE, 
                    ty * TILE_SIZE, 
                    TILE_SIZE, 
                    TILE_SIZE
                );
            }
        }
    }

    ctx.restore();
    coordsDisplay.textContent = `Zoom: ${camera.zoom.toFixed(2)}x | Drag to Pan, Scroll to Zoom`;
}

// Init
resize();