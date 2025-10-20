/**
 * Cyber Rogue - A fast-paced 2D arcade action game
 * Story: A rogue AI escapes into a cyberpunk city grid
 */

// Game configuration
var game = new panda.Game({
    name: 'Cyber Rogue',
    version: '1.0.0',
    
    // Target selector for the game canvas
    container: '#game-container',
    
    // Screen size and scaling
    width: 1280,
    height: 720,
    scaleToFit: true,
    
    // Game states/scenes to include
    scenes: [
        'Boot',
        'Preload',
        'Menu',
        'Tutorial',
        'Game',
        'Upgrade',
        'GameOver',
        'Leaderboard'
    ],
    
    // Load additional PIXI plugins
    pixiPlugins: [
        'pixi-filters', // for advanced filter effects
        'pixi-particles' // for particle effects
    ],
    
    // Storage settings for saving progress and leaderboard
    storage: {
        id: 'cyber-rogue-save',
        data: {
            highScore: 0,
            unlockedWeapons: [],
            unlockedSkills: [],
            leaderboard: []
        }
    },
    
    // Debug settings (disable in production)
    debug: {
        enabled: true,
        physics: false
    }
});

/**
 * Game constants and settings
 */
game.CONFIG = {
    // Player settings
    PLAYER: {
        SPEED: 300,
        MAX_HEALTH: 100,
        MAX_SHIELD: 50,
        MELEE_DAMAGE: 25,
        RANGED_DAMAGE: 10,
        DASH_COOLDOWN: 1000
    },
    
    // Enemy settings
    ENEMY: {
        BASIC: {
            SPEED: 150,
            HEALTH: 30,
            DAMAGE: 10,
            SCORE: 100
        },
        RANGED: {
            SPEED: 100,
            HEALTH: 20,
            DAMAGE: 15,
            SCORE: 150,
            PROJECTILE_SPEED: 200
        },
        BOSS: {
            SPEED: 80,
            HEALTH: 500,
            DAMAGE: 25,
            SCORE: 1000,
            SPAWN_INTERVAL: 60000 // Boss every 60 seconds
        }
    },
    
    // Weapon settings
    WEAPON: {
        MELEE: {
            COOLDOWN: 400,
            RANGE: 80
        },
        RANGED: {
            COOLDOWN: 800,
            PROJECTILE_SPEED: 600,
            RANGE: 500
        }
    },
    
    // Combo system settings
    COMBO: {
        DECAY_TIME: 3000,
        MULTIPLIER_STEPS: [1, 1.5, 2, 3, 5]
    },
    
    // Level generation settings
    LEVEL: {
        WIDTH: 3000,
        HEIGHT: 1600,
        OBSTACLE_COUNT: 30,
        POWERUP_COUNT: 10,
        BACKGROUND_LAYERS: 5
    }
};

// Import game modules
game.module(
    'game.main'
)
.require(
    'engine.core',
    'engine.renderer',
    'engine.scene',
    'engine.physics',
    'engine.audio',
    'engine.storage'
)
.body(function() {
    console.log('Cyber Rogue game initialized');
});