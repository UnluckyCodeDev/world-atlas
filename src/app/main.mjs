const canvas = document.getElementById('map-canvas');
const ctx = canvas.getContext('2d');
const coordsDisplay = document.getElementById('coords');

// State
const REGION_ID = 'aurora-basin';
const ZOOM = 1;
const TILE_SIZE = 256;

// Resize canvas to fit screen
function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    render();
}
window.addEventListener('resize', resize);

// A simple cache to store loaded images so we don't fetch the same tile twice
const tileCache = new Map();

function loadTile(x, y) {
    const key = `${x}_${y}`;
    if (tileCache.has(key)) return tileCache.get(key);

    const img = new Image();
    // Relative path to the tile
    img.src = `./tiles/${REGION_ID}/${ZOOM}/${x}/${y}.webp`;
    
    // We store the image immediately; it will draw once loaded
    tileCache.set(key, img);
    img.onload = () => render(); // Redraw when a new tile arrives
    return img;
}

function render() {
    // Clear screen
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // For this initial test, we will just center the map and draw it.
    // The zoom 1 map is 2x2 tiles (512x512 pixels total).
    const mapWidth = TILE_SIZE * Math.pow(2, ZOOM);
    const mapHeight = mapWidth;

    const startX = (canvas.width - mapWidth) / 2;
    const startY = (canvas.height - mapHeight) / 2;

    // Draw the 2x2 grid
    for (let x = 0; x < 2; x++) {
        for (let y = 0; y < 2; y++) {
            const img = loadTile(x, y);
            if (img.complete) {
                ctx.drawImage(
                    img, 
                    startX + (x * TILE_SIZE), 
                    startY + (y * TILE_SIZE), 
                    TILE_SIZE, 
                    TILE_SIZE
                );
            }
        }
    }

    coordsDisplay.textContent = `Rendering ${tileCache.size} tiles from ${REGION_ID}`;
}

// Start
resize();