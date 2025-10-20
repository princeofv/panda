/**
 * Level Generator
 * Procedurally generates game levels
 */
game.module(
    'game.utils.level-generator'
)
.body(function() {
    
    game.createClass('LevelGenerator', {
        init: function() {
            // Initialize random seed if needed
            this.seed = Math.random() * 10000 | 0;
        },
        
        setSeed: function(seed) {
            this.seed = seed;
        },
        
        generate: function(options) {
            // Set up options with defaults
            const width = options.width || game.CONFIG.LEVEL.WIDTH;
            const height = options.height || game.CONFIG.LEVEL.HEIGHT;
            const obstacleCount = options.obstacleCount || game.CONFIG.LEVEL.OBSTACLE_COUNT;
            const powerupCount = options.powerupCount || game.CONFIG.LEVEL.POWERUP_COUNT;
            
            // Create level data object
            const levelData = {
                width: width,
                height: height,
                playerStart: {
                    x: width / 2,
                    y: height / 2
                },
                obstacles: [],
                powerups: [],
                enemySpawns: []
            };
            
            // Generate obstacles
            this.generateObstacles(levelData, obstacleCount);
            
            // Generate powerups
            this.generatePowerups(levelData, powerupCount);
            
            // Generate enemy spawn points
            this.generateEnemySpawns(levelData);
            
            return levelData;
        },
        
        generateObstacles: function(levelData, count) {
            // Create a grid layout for obstacles
            const gridSize = 200; // Size of each grid cell
            const gridWidth = Math.ceil(levelData.width / gridSize);
            const gridHeight = Math.ceil(levelData.height / gridSize);
            
            // Create grid cells
            const grid = [];
            for (let y = 0; y < gridHeight; y++) {
                for (let x = 0; x < gridWidth; x++) {
                    grid.push({
                        x: x,
                        y: y,
                        used: false
                    });
                }
            }
            
            // Shuffle grid cells
            this.shuffleArray(grid);
            
            // Reserve center area for player start (no obstacles)
            const centerX = Math.floor(gridWidth / 2);
            const centerY = Math.floor(gridHeight / 2);
            grid.forEach(cell => {
                if (cell.x >= centerX - 1 && cell.x <= centerX + 1 && 
                    cell.y >= centerY - 1 && cell.y <= centerY + 1) {
                    cell.used = true;
                }
            });
            
            // Generate obstacles based on grid
            for (let i = 0; i < grid.length && levelData.obstacles.length < count; i++) {
                const cell = grid[i];
                
                // Skip used cells
                if (cell.used) continue;
                
                // Mark cell as used
                cell.used = true;
                
                // Random obstacle type (0: block, 1: horizontal, 2: vertical)
                const type = Math.floor(Math.random() * 3);
                
                // Create obstacle
                const obstacle = this.createObstacle(cell.x * gridSize, cell.y * gridSize, type, gridSize);
                levelData.obstacles.push(obstacle);
            }
        },
        
        createObstacle: function(x, y, type, gridSize) {
            // Add some randomness to position within cell
            const posX = x + gridSize * 0.1 + Math.random() * gridSize * 0.4;
            const posY = y + gridSize * 0.1 + Math.random() * gridSize * 0.4;
            
            // Create obstacle based on type
            switch (type) {
                case 0: // Block
                    return {
                        x: posX,
                        y: posY,
                        width: 40 + Math.random() * 40,
                        height: 40 + Math.random() * 40,
                        type: 'block'
                    };
                case 1: // Horizontal barrier
                    return {
                        x: posX,
                        y: posY,
                        width: gridSize * 0.8,
                        height: 20 + Math.random() * 20,
                        type: 'horizontal'
                    };
                case 2: // Vertical barrier
                    return {
                        x: posX,
                        y: posY,
                        width: 20 + Math.random() * 20,
                        height: gridSize * 0.8,
                        type: 'vertical'
                    };
                default:
                    return {
                        x: posX,
                        y: posY,
                        width: 50,
                        height: 50,
                        type: 'block'
                    };
            }
        },
        
        generatePowerups: function(levelData, count) {
            // Place powerups away from obstacles
            for (let i = 0; i < count; i++) {
                // Keep trying until we find a valid position
                let attempts = 0;
                let valid = false;
                let x, y;
                
                while (!valid && attempts < 50) {
                    // Random position within level
                    x = 100 + Math.random() * (levelData.width - 200);
                    y = 100 + Math.random() * (levelData.height - 200);
                    
                    // Check distance from player start
                    const playerDist = this.getDistance(
                        x, y, 
                        levelData.playerStart.x, levelData.playerStart.y
                    );
                    
                    if (playerDist < 200) {
                        attempts++;
                        continue;
                    }
                    
                    // Check collision with obstacles
                    valid = true;
                    for (const obstacle of levelData.obstacles) {
                        // Expand obstacle bounds slightly
                        const expandedObstacle = {
                            x: obstacle.x - 30,
                            y: obstacle.y - 30,
                            width: obstacle.width + 60,
                            height: obstacle.height + 60
                        };
                        
                        if (this.checkCollision(x, y, 20, 20, expandedObstacle)) {
                            valid = false;
                            break;
                        }
                    }
                    
                    // Check collision with existing powerups
                    if (valid) {
                        for (const powerup of levelData.powerups) {
                            const dist = this.getDistance(x, y, powerup.x, powerup.y);
                            if (dist < 100) {
                                valid = false;
                                break;
                            }
                        }
                    }
                    
                    attempts++;
                }
                
                // If found valid position, add powerup
                if (valid) {
                    // Random powerup type
                    const types = ['health', 'shield', 'weapon', 'score'];
                    const type = types[Math.floor(Math.random() * types.length)];
                    
                    levelData.powerups.push({
                        x: x,
                        y: y,
                        type: type
                    });
                }
            }
        },
        
        generateEnemySpawns: function(levelData) {
            // Create enemy spawn points around the edges of the level
            const margin = 200;
            const step = 400;
            
            // Top edge
            for (let x = margin; x < levelData.width - margin; x += step) {
                levelData.enemySpawns.push({
                    x: x,
                    y: margin
                });
            }
            
            // Right edge
            for (let y = margin; y < levelData.height - margin; y += step) {
                levelData.enemySpawns.push({
                    x: levelData.width - margin,
                    y: y
                });
            }
            
            // Bottom edge
            for (let x = levelData.width - margin; x > margin; x -= step) {
                levelData.enemySpawns.push({
                    x: x,
                    y: levelData.height - margin
                });
            }
            
            // Left edge
            for (let y = levelData.height - margin; y > margin; y -= step) {
                levelData.enemySpawns.push({
                    x: margin,
                    y: y
                });
            }
            
            // Shuffle spawn points
            this.shuffleArray(levelData.enemySpawns);
        },
        
        getDistance: function(x1, y1, x2, y2) {
            const dx = x2 - x1;
            const dy = y2 - y1;
            return Math.sqrt(dx * dx + dy * dy);
        },
        
        checkCollision: function(x, y, width, height, obstacle) {
            return !(
                x + width < obstacle.x ||
                x > obstacle.x + obstacle.width ||
                y + height < obstacle.y ||
                y > obstacle.y + obstacle.height
            );
        },
        
        shuffleArray: function(array) {
            for (let i = array.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [array[i], array[j]] = [array[j], array[i]];
            }
            return array;
        }
    });
    
});