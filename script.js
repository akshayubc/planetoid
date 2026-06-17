// Game state management
const GameState = {
    START: 'start',
    PLAYING: 'playing',
    GAME_OVER: 'game_over'
};

let gameState = GameState.START;
let canvas, ctx;
let gameLoop;

let player;
let bullets = [];
let asteroids = [];
let particles = [];
let stars = [];

let images = {
    player: null,
    bullet: null,
    orangeAsteroid: null,
    purpleAsteroid: null,
    redAsteroid: null
};

const GAME_CONFIG = {
    canvasWidth: 800,
    canvasHeight: 600,
    playerSpeed: 5,
    bulletSpeed: 10,
    asteroidSpeed: 3,
    asteroidSpawnRate: 0.08,
    playerSize: 120,
    bulletSize: 10,
    asteroidSize: 40,
    maxHealth: 100,
    playerMarginY: 10,
    gunOffsetY: 45,
    asteroidSpawnBuffer: 25
};

const keys = {
    up: false,
    down: false,
    space: false
};

let score = 0;
let health = GAME_CONFIG.maxHealth;
let lastShot = 0;
const SHOT_COOLDOWN = 180;

const ASTEROID_TYPES = [
  { color: '#c4784a', shadow: '#8b5230', highlight: '#e8a070' },
  { color: '#7b6b9a', shadow: '#524a6e', highlight: '#a898c0' },
  { color: '#b84a4a', shadow: '#7a3030', highlight: '#d87070' }
];

document.addEventListener('DOMContentLoaded', function() {
    initializeGame();
    setupEventListeners();
});

function initializeGame() {
    canvas = document.getElementById('gameCanvas');
    if (!canvas) {
        console.error('Canvas not found!');
        return;
    }
    ctx = canvas.getContext('2d');
    canvas.width = GAME_CONFIG.canvasWidth;
    canvas.height = GAME_CONFIG.canvasHeight;

    initStars();
    loadImages();

    player = {
        x: canvas.width - GAME_CONFIG.playerSize - 20,
        y: canvas.height / 2 - GAME_CONFIG.playerSize / 2,
        width: GAME_CONFIG.playerSize,
        height: GAME_CONFIG.playerSize,
        speed: GAME_CONFIG.playerSpeed
    };

    resetGame();
}

function loadImages() {
    const imagePromises = [
        loadImage('Man.png', 'player'),
        loadImage('Bullet.png', 'bullet'),
        loadImage('Orange Asteroid.png', 'orangeAsteroid'),
        loadImage('Purple Asteroid.png', 'purpleAsteroid'),
        loadImage('Red Asteroid.png', 'redAsteroid')
    ];

    Promise.all(imagePromises).catch((error) => {
        console.error('Error loading images:', error);
    });
}

function loadImage(src, key) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            images[key] = img;
            resolve(img);
        };
        img.onerror = () => {
            console.error(`Failed to load image: ${src}`);
            reject(new Error(`Failed to load ${src}`));
        };
        img.src = src;
    });
}

function initStars() {
    stars = [];
    for (let i = 0; i < 120; i++) {
        stars.push({
            x: Math.random() * GAME_CONFIG.canvasWidth,
            y: Math.random() * GAME_CONFIG.canvasHeight,
            size: Math.random() * 1.8 + 0.3,
            brightness: Math.random() * 0.6 + 0.2,
            twinkleSpeed: Math.random() * 0.002 + 0.001,
            twinkleOffset: Math.random() * Math.PI * 2,
            layer: Math.random() < 0.3 ? 2 : 1
        });
    }
}

function setupEventListeners() {
    document.getElementById('startButton').addEventListener('click', startGame);
    document.getElementById('restartButton').addEventListener('click', restartGame);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    canvas.addEventListener('click', handleMouseClick);
    setupMobileControls();
}

function setupMobileControls() {
    const moveUpBtn = document.getElementById('moveUp');
    const moveDownBtn = document.getElementById('moveDown');
    const shootBtn = document.getElementById('shootBtn');

    moveUpBtn.addEventListener('touchstart', (e) => { e.preventDefault(); keys.up = true; });
    moveUpBtn.addEventListener('touchend', (e) => { e.preventDefault(); keys.up = false; });
    moveDownBtn.addEventListener('touchstart', (e) => { e.preventDefault(); keys.down = true; });
    moveDownBtn.addEventListener('touchend', (e) => { e.preventDefault(); keys.down = false; });
    shootBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (gameState === GameState.PLAYING) shootBullet();
    });
    moveUpBtn.addEventListener('mousedown', () => keys.up = true);
    moveUpBtn.addEventListener('mouseup', () => keys.up = false);
    moveDownBtn.addEventListener('mousedown', () => keys.down = true);
    moveDownBtn.addEventListener('mouseup', () => keys.down = false);
    shootBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (gameState === GameState.PLAYING) shootBullet();
    });
}

function handleKeyDown(event) {
    switch (event.code) {
        case 'ArrowUp':
            keys.up = true;
            event.preventDefault();
            break;
        case 'ArrowDown':
            keys.down = true;
            event.preventDefault();
            break;
        case 'Space':
            keys.space = true;
            event.preventDefault();
            break;
    }
}

function handleKeyUp(event) {
    switch (event.code) {
        case 'ArrowUp': keys.up = false; break;
        case 'ArrowDown': keys.down = false; break;
        case 'Space': keys.space = false; break;
    }
}

function handleMouseClick() {
    if (gameState === GameState.PLAYING) shootBullet();
}

function startGame() {
    gameState = GameState.PLAYING;
    showScreen('gameScreen');
    if (gameLoop) clearInterval(gameLoop);
    gameLoop = setInterval(updateGame, 1000 / 60);
}

function restartGame() {
    resetGame();
    startGame();
}

function resetGame() {
    score = 0;
    health = GAME_CONFIG.maxHealth;
    bullets = [];
    asteroids = [];
    particles = [];
    lastShot = 0;

    if (player) {
        player.x = canvas.width - GAME_CONFIG.playerSize - 20;
        player.y = canvas.height / 2 - GAME_CONFIG.playerSize / 2;
    }

    updateUI();
}

function updateGame() {
    if (gameState !== GameState.PLAYING) return;

    drawBackground();
    updatePlayer();
    updateBullets();
    updateAsteroids();
    updateParticles();
    checkCollisions();

    drawEarth();
    drawPlayer();
    drawBullets();
    drawAsteroids();
    drawParticles();
    checkGameOver();
}

function drawBackground() {
    const w = canvas.width;
    const h = canvas.height;

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0a0f1a');
    bg.addColorStop(0.5, '#0d1525');
    bg.addColorStop(1, '#080c14');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const nebula = ctx.createRadialGradient(w * 0.3, h * 0.4, 0, w * 0.3, h * 0.4, w * 0.6);
    nebula.addColorStop(0, 'rgba(61, 214, 200, 0.04)');
    nebula.addColorStop(1, 'transparent');
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, w, h);

    const nebula2 = ctx.createRadialGradient(w * 0.8, h * 0.7, 0, w * 0.8, h * 0.7, w * 0.4);
    nebula2.addColorStop(0, 'rgba(255, 107, 74, 0.03)');
    nebula2.addColorStop(1, 'transparent');
    ctx.fillStyle = nebula2;
    ctx.fillRect(0, 0, w, h);

    const time = Date.now() * 0.001;
    for (const star of stars) {
        const twinkle = Math.sin(time * star.twinkleSpeed * 1000 + star.twinkleOffset) * 0.3 + 0.7;
        const alpha = star.brightness * twinkle;
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        const s = star.size * (star.layer === 2 ? 1.4 : 1);
        ctx.fillRect(star.x, star.y, s, s);
    }
}

function drawEarth() {
    const cx = canvas.width - 18;
    const cy = canvas.height / 2;
    const radius = 90;

    const glow = ctx.createRadialGradient(cx, cy, radius * 0.6, cx, cy, radius * 1.8);
    glow.addColorStop(0, 'rgba(61, 214, 200, 0.12)');
    glow.addColorStop(0.5, 'rgba(61, 214, 200, 0.04)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - radius * 2, cy - radius * 2, radius * 4, radius * 4);

    const earthGrad = ctx.createRadialGradient(cx - 20, cy - 20, 0, cx, cy, radius);
    earthGrad.addColorStop(0, '#4a9fd4');
    earthGrad.addColorStop(0.4, '#2d7ab5');
    earthGrad.addColorStop(0.7, '#1a5a8a');
    earthGrad.addColorStop(1, '#0d3a5c');
    ctx.fillStyle = earthGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(45, 140, 80, 0.7)';
    ctx.beginPath();
    ctx.ellipse(cx - 15, cy - 10, 28, 18, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 10, cy + 25, 22, 14, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx - 5, cy + 35, 18, 12, 0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.beginPath();
    ctx.arc(cx - 25, cy - 30, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(61, 214, 200, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 4, 0, Math.PI * 2);
    ctx.stroke();
}

function updatePlayer() {
    const margin = GAME_CONFIG.playerMarginY;
    if (keys.up && player.y > margin) player.y -= player.speed;
    if (keys.down && player.y < canvas.height - player.height - margin) player.y += player.speed;

    if (keys.space) shootBullet();
}

function getShootableYRange() {
    const { playerMarginY, gunOffsetY, playerSize, asteroidSpawnBuffer } = GAME_CONFIG;
    const minGunY = playerMarginY + gunOffsetY + asteroidSpawnBuffer;
    const maxGunY = canvas.height - playerMarginY - playerSize + gunOffsetY - asteroidSpawnBuffer;
    return { minGunY, maxGunY };
}

function shootBullet() {
    const now = Date.now();
    if (now - lastShot < SHOT_COOLDOWN) return;
    lastShot = now;

    const gunY = player.y + GAME_CONFIG.gunOffsetY;

    bullets.push({
        x: player.x - GAME_CONFIG.bulletSize,
        y: gunY - GAME_CONFIG.bulletSize / 2,
        width: GAME_CONFIG.bulletSize,
        height: GAME_CONFIG.bulletSize,
        speed: GAME_CONFIG.bulletSpeed,
        trail: []
    });
}

function updateBullets() {
    for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 6) b.trail.shift();
        b.x -= b.speed;
        if (b.x < -20) bullets.splice(i, 1);
    }
}

function updateAsteroids() {
    if (Math.random() < GAME_CONFIG.asteroidSpawnRate) spawnAsteroid();

    for (let i = asteroids.length - 1; i >= 0; i--) {
        asteroids[i].x += asteroids[i].speed;
        if (asteroids[i].x > canvas.width + asteroids[i].size) asteroids.splice(i, 1);
    }
}

function spawnAsteroid() {
    const type = ASTEROID_TYPES[Math.floor(Math.random() * ASTEROID_TYPES.length)];
    const { minGunY, maxGunY } = getShootableYRange();

    let size = GAME_CONFIG.asteroidSize + Math.random() * 15;
    if (Math.random() < 0.33) {
        size += 10;
    }

    const centerY = minGunY + Math.random() * (maxGunY - minGunY);
    const y = centerY - size / 2;

    const craterCount = Math.floor(Math.random() * 3) + 2;
    const craters = [];
    for (let i = 0; i < craterCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.random() * (size / 3);
        craters.push({
            x: Math.cos(angle) * distance,
            y: Math.sin(angle) * distance,
            r: size / 10 + Math.random() * (size / 14)
        });
    }

    asteroids.push({
        x: -size,
        y,
        size,
        speed: GAME_CONFIG.asteroidSpeed + Math.random() * 2,
        color: type.color,
        shadowColor: type.shadow,
        highlightColor: type.highlight,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.03,
        craters,
        width: size,
        height: size
    });
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].x += particles[i].vx;
        particles[i].y += particles[i].vy;
        particles[i].vx *= 0.96;
        particles[i].vy *= 0.96;
        particles[i].life--;
        particles[i].alpha = particles[i].life / particles[i].maxLife;
        if (particles[i].life <= 0) particles.splice(i, 1);
    }
}

function createExplosion(x, y, color) {
    for (let i = 0; i < 20; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 5 + 2;
        particles.push({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: Math.random() * 3 + 1.5,
            life: 25 + Math.random() * 15,
            maxLife: 40,
            alpha: 1,
            color: color || `hsl(${Math.random() * 30 + 15}, 80%, ${Math.random() * 30 + 50}%)`
        });
    }
}

function checkCollisions() {
    for (let i = bullets.length - 1; i >= 0; i--) {
        for (let j = asteroids.length - 1; j >= 0; j--) {
            if (checkCollision(bullets[i], asteroids[j])) {
                createExplosion(
                    asteroids[j].x + asteroids[j].size / 2,
                    asteroids[j].y + asteroids[j].size / 2,
                    asteroids[j].color
                );
                bullets.splice(i, 1);
                asteroids.splice(j, 1);
                score += 10;
                updateUI();
                break;
            }
        }
    }

    for (let i = asteroids.length - 1; i >= 0; i--) {
        if (checkCollision(player, asteroids[i])) {
            createExplosion(
                asteroids[i].x + asteroids[i].size / 2,
                asteroids[i].y + asteroids[i].size / 2,
                '#ff6b4a'
            );
            asteroids.splice(i, 1);
            health -= 20;
            updateUI();
        }
    }
}

function checkCollision(obj1, obj2) {
    const w1 = obj1.width ?? obj1.size ?? GAME_CONFIG.bulletSize;
    const h1 = obj1.height ?? obj1.size ?? GAME_CONFIG.bulletSize;
    const w2 = obj2.width ?? obj2.size;
    const h2 = obj2.height ?? obj2.size;
    return obj1.x < obj2.x + w2 &&
           obj1.x + w1 > obj2.x &&
           obj1.y < obj2.y + h2 &&
           obj1.y + h1 > obj2.y;
}

function checkGameOver() {
    if (health <= 0) { gameOver(); return; }
    for (const asteroid of asteroids) {
        if (asteroid.x + asteroid.size > canvas.width - 50) {
            gameOver();
            break;
        }
    }
}

function gameOver() {
    gameState = GameState.GAME_OVER;
    clearInterval(gameLoop);
    document.getElementById('finalScore').textContent = score;
    showScreen('gameOverScreen');
}

function drawPlayer() {
    const { x, y, width, height } = player;

    if (images.player) {
        ctx.drawImage(images.player, x, y, width, height);
        return;
    }

    ctx.fillStyle = '#4A90E2';
    ctx.fillRect(x, y, width, height);
}

function drawBullets() {
    for (const bullet of bullets) {
        if (images.bullet) {
            ctx.drawImage(images.bullet, bullet.x, bullet.y, bullet.width, bullet.height);
            continue;
        }

        ctx.save();
        ctx.shadowColor = '#FFD700';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bullet.x + 2, bullet.y + 2, bullet.width - 4, bullet.height - 4);
        ctx.restore();
    }
}

function drawAsteroids() {
    for (const asteroid of asteroids) {
        asteroid.rotation += asteroid.rotationSpeed;
        const r = asteroid.size / 2;

        ctx.save();
        ctx.translate(asteroid.x + r, asteroid.y + r);
        ctx.rotate(asteroid.rotation);

        ctx.fillStyle = asteroid.shadowColor;
        ctx.beginPath();
        ctx.arc(2, 2, r, 0, Math.PI * 2);
        ctx.fill();

        const bodyGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 0, 0, 0, r);
        bodyGrad.addColorStop(0, asteroid.highlightColor);
        bodyGrad.addColorStop(0.6, asteroid.color);
        bodyGrad.addColorStop(1, asteroid.shadowColor);
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        for (const crater of asteroid.craters) {
            ctx.beginPath();
            ctx.arc(crater.x, crater.y, crater.r, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.beginPath();
        ctx.arc(-r * 0.35, -r * 0.35, r * 0.15, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

function drawParticles() {
    for (const particle of particles) {
        ctx.save();
        ctx.globalAlpha = particle.alpha;
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

function updateUI() {
    document.getElementById('scoreValue').textContent = score;
    const healthVal = Math.max(0, health);
    document.getElementById('healthValue').textContent = healthVal;

    const healthBar = document.getElementById('healthBar');
    const pct = (healthVal / GAME_CONFIG.maxHealth) * 100;
    healthBar.style.width = pct + '%';
    healthBar.classList.toggle('low', pct <= 30);
}

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => screen.classList.add('hidden'));
    document.getElementById(screenId).classList.remove('hidden');
}
