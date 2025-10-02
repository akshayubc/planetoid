// Game state management
const GameState = {
    START: 'start',
    PLAYING: 'playing',
    GAME_OVER: 'game_over'
};

let gameState = GameState.START;
let canvas, ctx;
let gameLoop;

// Game objects
let player;
let bullets = [];
let asteroids = [];
let particles = [];

// Image assets
let images = {
    player: null,
    bullet: null,
    orangeAsteroid: null,
    purpleAsteroid: null,
    redAsteroid: null
};

// Game settings
const GAME_CONFIG = {
    canvasWidth: 800,
    canvasHeight: 600,
    playerSpeed: 5,
    bulletSpeed: 8,
    asteroidSpeed: 3,
    asteroidSpawnRate: 0.08,
    playerSize: 120,
    bulletSize: 10,
    asteroidSize: 40,
    maxHealth: 100
};

// Input handling
const keys = {
    up: false,
    down: false,
    space: false
};

// Game stats
let score = 0;
let health = GAME_CONFIG.maxHealth;

// Initialize game when page loads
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
    
    // Set canvas size
    canvas.width = GAME_CONFIG.canvasWidth;
    canvas.height = GAME_CONFIG.canvasHeight;
    
    // Load images
    loadImages();
    
    // Initialize player
    player = {
        x: canvas.width - GAME_CONFIG.playerSize - 20,
        y: canvas.height / 2 - GAME_CONFIG.playerSize / 2,
        width: GAME_CONFIG.playerSize,
        height: GAME_CONFIG.playerSize,
        speed: GAME_CONFIG.playerSpeed
    };
    
    // Reset game state
    resetGame();
}

function loadImages() {
    // Create image loading promises
    const imagePromises = [
        loadImage('Man.png', 'player'),
        loadImage('Bullet.png', 'bullet'),
        loadImage('Orange Asteroid.png', 'orangeAsteroid'),
        loadImage('Purple Asteroid.png', 'purpleAsteroid'),
        loadImage('Red Asteroid.png', 'redAsteroid')
    ];
    
    Promise.all(imagePromises).then(() => {
        console.log('All images loaded successfully');
    }).catch((error) => {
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

function setupEventListeners() {
    // Start button
    document.getElementById('startButton').addEventListener('click', startGame);
    
    // Restart button
    document.getElementById('restartButton').addEventListener('click', restartGame);
    
    // Keyboard controls
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    
    // Mouse controls
    canvas.addEventListener('click', handleMouseClick);
    
    // Mobile touch controls
    setupMobileControls();
}

function setupMobileControls() {
    const moveUpBtn = document.getElementById('moveUp');
    const moveDownBtn = document.getElementById('moveDown');
    const shootBtn = document.getElementById('shootBtn');
    
    // Move up button
    moveUpBtn.addEventListener('touchstart', function(e) {
        e.preventDefault();
        keys.up = true;
    });
    moveUpBtn.addEventListener('touchend', function(e) {
        e.preventDefault();
        keys.up = false;
    });
    
    // Move down button
    moveDownBtn.addEventListener('touchstart', function(e) {
        e.preventDefault();
        keys.down = true;
    });
    moveDownBtn.addEventListener('touchend', function(e) {
        e.preventDefault();
        keys.down = false;
    });
    
    // Shoot button
    shootBtn.addEventListener('touchstart', function(e) {
        e.preventDefault();
        if (gameState === GameState.PLAYING) {
            shootBullet();
        }
    });
    
    // Also add mouse support for desktop testing
    moveUpBtn.addEventListener('mousedown', () => keys.up = true);
    moveUpBtn.addEventListener('mouseup', () => keys.up = false);
    moveDownBtn.addEventListener('mousedown', () => keys.down = true);
    moveDownBtn.addEventListener('mouseup', () => keys.down = false);
    shootBtn.addEventListener('click', function(e) {
        e.preventDefault();
        if (gameState === GameState.PLAYING) {
            shootBullet();
        }
    });
}

function handleKeyDown(event) {
    switch(event.code) {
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
    switch(event.code) {
        case 'ArrowUp':
            keys.up = false;
            break;
        case 'ArrowDown':
            keys.down = false;
            break;
        case 'Space':
            keys.space = false;
            break;
    }
}

function handleMouseClick(event) {
    if (gameState === GameState.PLAYING) {
        shootBullet();
    }
}

function startGame() {
    gameState = GameState.PLAYING;
    showScreen('gameScreen');
    
    if (gameLoop) {
        clearInterval(gameLoop);
    }
    gameLoop = setInterval(updateGame, 1000/60); // 60 FPS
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
    
    // Reset player position
    if (player) {
        player.x = canvas.width - GAME_CONFIG.playerSize - 20;
        player.y = canvas.height / 2 - GAME_CONFIG.playerSize / 2;
    }
    
    // Update UI
    updateUI();
}

function updateGame() {
    if (gameState !== GameState.PLAYING) return;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw background stars
    drawStars();
    
    // Update player
    updatePlayer();
    
    // Update bullets
    updateBullets();
    
    // Update asteroids
    updateAsteroids();
    
    // Update particles
    updateParticles();
    
    // Check collisions
    checkCollisions();
    
    // Draw everything
    drawPlayer();
    drawBullets();
    drawAsteroids();
    drawParticles();
    
    // Check game over condition
    checkGameOver();
}

function drawStars() {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    for (let i = 0; i < 50; i++) {
        const x = (i * 37) % canvas.width;
        const y = (i * 73) % canvas.height;
        const size = Math.sin(Date.now() * 0.001 + i) * 0.5 + 1;
        ctx.fillRect(x, y, size, size);
    }
}

function updatePlayer() {
    if (keys.up && player.y > 0) {
        player.y -= player.speed;
    }
    if (keys.down && player.y < canvas.height - player.height) {
        player.y += player.speed;
    }
    
    // Auto-shoot when space is held
    if (keys.space && Math.random() < 0.3) {
        shootBullet();
    }
}

function shootBullet() {
    bullets.push({
        x: player.x - GAME_CONFIG.bulletSize, // Start from the front of the player
        y: player.y + player.height / 2 - GAME_CONFIG.bulletSize / 2,
        width: GAME_CONFIG.bulletSize,
        height: GAME_CONFIG.bulletSize,
        speed: GAME_CONFIG.bulletSpeed
    });
}

function updateBullets() {
    for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].x -= bullets[i].speed;
        
        // Remove bullets that are off screen (moved past left edge)
        if (bullets[i].x < -bullets[i].width) {
            bullets.splice(i, 1);
        }
    }
}

function updateAsteroids() {
    // Spawn new asteroids
    if (Math.random() < GAME_CONFIG.asteroidSpawnRate) {
        spawnAsteroid();
    }
    
    // Update existing asteroids
    for (let i = asteroids.length - 1; i >= 0; i--) {
        asteroids[i].x += asteroids[i].speed;
        
        // Remove asteroids that are off screen (moved past right edge)
        if (asteroids[i].x > canvas.width + asteroids[i].size) {
            asteroids.splice(i, 1);
        }
    }
}

function spawnAsteroid() {
    const asteroidColors = [
        { color: '#FF8C42', shadowColor: '#E6732A' }, // Orange
        { color: '#8B5CF6', shadowColor: '#7C3AED' }, // Purple  
        { color: '#EF4444', shadowColor: '#DC2626' }  // Red
    ];
    
    const randomColor = asteroidColors[Math.floor(Math.random() * asteroidColors.length)];
    
    // Determine spawn position and size based on Y position
    let y = Math.random() * (canvas.height - 100); // Leave space at bottom
    let size;
    
    // If spawning in bottom third of screen, use larger asteroids only
    if (y > canvas.height * 0.66) {
        size = GAME_CONFIG.asteroidSize + 10 + Math.random() * 15; // Larger asteroids
    } else {
        size = GAME_CONFIG.asteroidSize + Math.random() * 15; // Normal size variation
    }
    
    const speed = GAME_CONFIG.asteroidSpeed + Math.random() * 2;
    
    asteroids.push({
        x: -size, // Start completely off-screen on the left
        y: y,
        size: size,
        speed: speed,
        color: randomColor.color,
        shadowColor: randomColor.shadowColor,
        rotation: 0,
        rotationSpeed: (Math.random() - 0.5) * 0.2,
        craters: Math.floor(Math.random() * 3) + 1 // Number of craters
    });
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].x += particles[i].vx;
        particles[i].y += particles[i].vy;
        particles[i].life--;
        particles[i].alpha = particles[i].life / particles[i].maxLife;
        
        if (particles[i].life <= 0) {
            particles.splice(i, 1);
        }
    }
}

function createExplosion(x, y) {
    for (let i = 0; i < 15; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 8,
            size: Math.random() * 4 + 2,
            life: 30,
            maxLife: 30,
            alpha: 1,
            color: `hsl(${Math.random() * 60 + 20}, 100%, 60%)`
        });
    }
}

function checkCollisions() {
    // Check bullet-asteroid collisions
    for (let i = bullets.length - 1; i >= 0; i--) {
        for (let j = asteroids.length - 1; j >= 0; j--) {
            if (checkCollision(bullets[i], asteroids[j])) {
                // Create explosion effect
                createExplosion(asteroids[j].x + asteroids[j].size/2, asteroids[j].y + asteroids[j].size/2);
                
                // Remove bullet and asteroid
                bullets.splice(i, 1);
                asteroids.splice(j, 1);
                
                // Increase score
                score += 10;
                updateUI();
                break;
            }
        }
    }
    
    // Check asteroid-player collisions
    for (let i = asteroids.length - 1; i >= 0; i--) {
        if (checkCollision(player, asteroids[i])) {
            // Create explosion effect
            createExplosion(asteroids[i].x + asteroids[i].size/2, asteroids[i].y + asteroids[i].size/2);
            
            // Remove asteroid and reduce health
            asteroids.splice(i, 1);
            health -= 20;
            updateUI();
        }
    }
}

function checkCollision(obj1, obj2) {
    return obj1.x < obj2.x + obj2.size &&
           obj1.x + obj1.width > obj2.x &&
           obj1.y < obj2.y + obj2.size &&
           obj1.y + obj1.height > obj2.y;
}

function checkGameOver() {
    if (health <= 0) {
        gameOver();
        return;
    }
    
    // Check if any asteroid reached the player (right side)
    for (let asteroid of asteroids) {
        if (asteroid.x + asteroid.size > canvas.width - 50) {
            gameOver();
            break;
        }
    }
}

function gameOver() {
    gameState = GameState.GAME_OVER;
    clearInterval(gameLoop);
    
    // Update final score
    document.getElementById('finalScore').textContent = score;
    
    showScreen('gameOverScreen');
}

function drawPlayer() {
    if (images.player) {
        ctx.drawImage(images.player, player.x, player.y, player.width, player.height);
    } else {
        // Fallback rectangle if image not loaded
        ctx.fillStyle = '#4A90E2';
        ctx.fillRect(player.x, player.y, player.width, player.height);
    }
}

function drawBullets() {
    for (let bullet of bullets) {
        // Draw bullet with glow effect
        ctx.save();
        
        // Outer glow
        ctx.shadowColor = '#FFD700';
        ctx.shadowBlur = 15;
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
        
        // Inner bright core
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bullet.x + 2, bullet.y + 2, bullet.width - 4, bullet.height - 4);
        
        ctx.restore();
    }
}

function drawAsteroids() {
    for (let asteroid of asteroids) {
        asteroid.rotation += asteroid.rotationSpeed;
        
        ctx.save();
        ctx.translate(asteroid.x + asteroid.size/2, asteroid.y + asteroid.size/2);
        ctx.rotate(asteroid.rotation);
        
        // Draw shadow/depth effect
        ctx.fillStyle = asteroid.shadowColor;
        ctx.beginPath();
        ctx.arc(-2, -2, asteroid.size/2, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw main asteroid body
        ctx.fillStyle = asteroid.color;
        ctx.beginPath();
        ctx.arc(0, 0, asteroid.size/2, 0, Math.PI * 2);
        ctx.fill();
        
        // Add crater details
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        for (let i = 0; i < asteroid.craters; i++) {
            const angle = (i / asteroid.craters) * Math.PI * 2;
            const distance = (asteroid.size / 4) + Math.random() * (asteroid.size / 4);
            const craterX = Math.cos(angle) * distance;
            const craterY = Math.sin(angle) * distance;
            const craterSize = asteroid.size / 8 + Math.random() * (asteroid.size / 12);
            
            ctx.beginPath();
            ctx.arc(craterX, craterY, craterSize, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Add highlights
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.beginPath();
        ctx.arc(-asteroid.size/4, -asteroid.size/4, asteroid.size/8, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }
}

function drawParticles() {
    for (let particle of particles) {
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
    document.getElementById('healthValue').textContent = Math.max(0, health);
}

function showScreen(screenId) {
    // Hide all screens
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.add('hidden');
    });
    
    // Show target screen
    document.getElementById(screenId).classList.remove('hidden');
}
