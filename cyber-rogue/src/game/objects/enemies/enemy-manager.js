/**
 * Enemy Manager
 * Handles spawning and managing enemies in the game
 */
game.module(
    'game.objects.enemies.enemy-manager'
)
.require(
    'engine.core',
    'game.objects.enemies.enemy-basic',
    'game.objects.enemies.enemy-ranged',
    'game.objects.enemies.enemy-boss'
)
.body(function() {
    
    game.createClass('EnemyManager', {
        // Spawn settings
        spawnRate: {
            min: 800,  // Minimum ms between spawns
            max: 2000  // Maximum ms between spawns
        },
        maxEnemies: 30,
        difficultyScaling: 0.1,  // Difficulty increase per minute
        
        init: function(options) {
            this.container = options.container;
            this.projectilesContainer = options.projectilesContainer;
            this.effectsContainer = options.effectsContainer;
            this.player = options.player;
            this.levelData = options.levelData;
            
            // Initialize collections
            this.enemies = [];
            this.projectiles = [];
            
            // Track spawn points
            this.spawnPoints = this.levelData.enemySpawns || [];
            
            // Enemy type distribution
            this.enemyTypes = {
                basic: { weight: 70, constructor: game.EnemyBasic },
                ranged: { weight: 30, constructor: game.EnemyRanged }
            };
            
            // Track boss
            this.boss = null;
            
            // Initialize difficulty
            this.difficultyLevel = 1;
            this.gameTime = 0;
            
            // Start with spawning disabled
            this.spawningEnabled = false;
            this.spawnTimer = null;
        },
        
        startSpawning: function() {
            // Enable spawning
            this.spawningEnabled = true;
            
            // Start spawn timer
            this.scheduleNextSpawn();
        },
        
        stopSpawning: function() {
            // Disable spawning
            this.spawningEnabled = false;
            
            // Clear spawn timer
            if (this.spawnTimer) {
                game.timer.remove(this.spawnTimer);
                this.spawnTimer = null;
            }
        },
        
        scheduleNextSpawn: function() {
            // Don't schedule if spawning is disabled
            if (!this.spawningEnabled) {
                return;
            }
            
            // Calculate time until next spawn based on difficulty
            const minTime = Math.max(this.spawnRate.min / this.difficultyLevel, 300);
            const maxTime = Math.max(this.spawnRate.max / this.difficultyLevel, 1000);
            const nextSpawnTime = minTime + Math.random() * (maxTime - minTime);
            
            // Schedule next spawn
            this.spawnTimer = game.timer.add(nextSpawnTime, this.spawnEnemy.bind(this));
        },
        
        spawnEnemy: function() {
            // Don't spawn if we already have max enemies
            if (this.enemies.length >= this.maxEnemies) {
                this.scheduleNextSpawn();
                return;
            }
            
            // Select a random spawn point
            let spawnPoint;
            if (this.spawnPoints.length > 0) {
                spawnPoint = this.spawnPoints[Math.floor(Math.random() * this.spawnPoints.length)];
            } else {
                // If no spawn points defined, spawn around the edge of the screen
                const playerPos = this.player.sprite.position;
                const screenWidth = game.width;
                const screenHeight = game.height;
                const margin = 100;
                
                // Select a side to spawn from (0: top, 1: right, 2: bottom, 3: left)
                const side = Math.floor(Math.random() * 4);
                
                switch (side) {
                    case 0: // Top
                        spawnPoint = {
                            x: playerPos.x - screenWidth/2 + Math.random() * screenWidth,
                            y: playerPos.y - screenHeight/2 - margin
                        };
                        break;
                    case 1: // Right
                        spawnPoint = {
                            x: playerPos.x + screenWidth/2 + margin,
                            y: playerPos.y - screenHeight/2 + Math.random() * screenHeight
                        };
                        break;
                    case 2: // Bottom
                        spawnPoint = {
                            x: playerPos.x - screenWidth/2 + Math.random() * screenWidth,
                            y: playerPos.y + screenHeight/2 + margin
                        };
                        break;
                    case 3: // Left
                        spawnPoint = {
                            x: playerPos.x - screenWidth/2 - margin,
                            y: playerPos.y - screenHeight/2 + Math.random() * screenHeight
                        };
                        break;
                }
            }
            
            // Select enemy type based on weights
            const enemyType = this.selectEnemyType();
            
            // Create enemy
            const enemy = this.createEnemy(enemyType, spawnPoint.x, spawnPoint.y);
            
            // Create spawn effect
            if (game.scene.effects) {
                // Teleport-in effect
                game.scene.effects.createTeleportEffect(
                    spawnPoint.x,
                    spawnPoint.y,
                    enemyType === 'ranged' ? '#ff00ff' : '#ffff00'
                );
            }
            
            // Schedule next spawn
            this.scheduleNextSpawn();
        },
        
        selectEnemyType: function() {
            // Calculate total weight
            let totalWeight = 0;
            for (const type in this.enemyTypes) {
                totalWeight += this.enemyTypes[type].weight;
            }
            
            // Select type based on weights
            let randomValue = Math.random() * totalWeight;
            
            for (const type in this.enemyTypes) {
                const weight = this.enemyTypes[type].weight;
                if (randomValue < weight) {
                    return type;
                }
                randomValue -= weight;
            }
            
            // Default to basic enemy
            return 'basic';
        },
        
        createEnemy: function(type, x, y) {
            // Get enemy constructor
            const EnemyClass = this.enemyTypes[type].constructor;
            
            // Create enemy instance
            const enemy = new EnemyClass({
                x: x,
                y: y,
                player: this.player,
                projectilesContainer: this.projectilesContainer,
                effectsContainer: this.effectsContainer,
                difficultyLevel: this.difficultyLevel
            });
            
            // Add to container
            this.container.addChild(enemy);
            
            // Add to enemies array
            this.enemies.push(enemy);
            
            return enemy;
        },
        
        spawnBoss: function() {
            // Don't spawn boss if one already exists
            if (this.boss && this.boss.alive) {
                return;
            }
            
            // Stop regular enemy spawning
            this.stopSpawning();
            
            // Find a suitable spawn location for boss (farther away from player)
            const playerPos = this.player.sprite.position;
            const angle = Math.random() * Math.PI * 2;
            const distance = 500;
            
            const spawnX = playerPos.x + Math.cos(angle) * distance;
            const spawnY = playerPos.y + Math.sin(angle) * distance;
            
            // Create boss entrance effect
            if (game.scene.effects) {
                game.scene.effects.createBossEntranceEffect(spawnX, spawnY);
                
                // Shake the camera
                if (game.scene.camera) {
                    game.scene.camera.shake(15, 1000);
                }
                
                // Play boss entrance sound
                game.audio.playSound('boss-entrance');
            }
            
            // Create boss after a short delay
            game.timer.add(2000, () => {
                this.boss = new game.EnemyBoss({
                    x: spawnX,
                    y: spawnY,
                    player: this.player,
                    projectilesContainer: this.projectilesContainer,
                    effectsContainer: this.effectsContainer,
                    difficultyLevel: this.difficultyLevel
                });
                
                // Create boss aura
                if (game.scene.effects && this.boss.sprite) {
                    this.bossAura = game.scene.effects.createBossAura(this.boss.sprite);
                }
            });
            
            // Add to container
            this.container.addChild(this.boss);
            
            // Add to enemies array
            this.enemies.push(this.boss);
            
            // Create boss entrance effect
            new game.Effect.BossEntrance(
                spawnX,
                spawnY,
                this.effectsContainer
            );
            
            // Play boss entrance sound
            game.audio.playSound('sfx-boss');
            
            // Resume regular enemy spawning after a delay
            game.timer.add(5000, function() {
                if (this.boss && this.boss.alive) {
                    this.startSpawning();
                }
            }.bind(this));
            
            return this.boss;
        },
        
        update: function() {
            // Update game time and difficulty
            this.gameTime += game.delta;
            this.updateDifficulty();
            
            // Update all enemies
            for (let i = this.enemies.length - 1; i >= 0; i--) {
                const enemy = this.enemies[i];
                
                // Check if enemy is still active
                if (!enemy.active) {
                    this.enemies.splice(i, 1);
                    continue;
                }
                
                // Update enemy
                enemy.update();
            }
            
            // Update all projectiles
            for (let i = this.projectiles.length - 1; i >= 0; i--) {
                const projectile = this.projectiles[i];
                
                // Check if projectile is still active
                if (!projectile.active) {
                    this.projectiles.splice(i, 1);
                    continue;
                }
                
                // Update projectile position
                projectile.position.x += projectile.velocity.x * game.delta;
                projectile.position.y += projectile.velocity.y * game.delta;
                
                // Update projectile rotation based on velocity
                projectile.rotation = Math.atan2(projectile.velocity.y, projectile.velocity.x);
                
                // Check range
                projectile.distanceTraveled += Math.sqrt(
                    projectile.velocity.x * projectile.velocity.x + 
                    projectile.velocity.y * projectile.velocity.y
                ) * game.delta;
                
                if (projectile.distanceTraveled >= projectile.range) {
                    projectile.remove();
                    this.projectiles.splice(i, 1);
                }
            }
        },
        
        updateDifficulty: function() {
            // Increase difficulty based on time
            const minutesPlayed = this.gameTime / 60;
            this.difficultyLevel = 1 + minutesPlayed * this.difficultyScaling;
            
            // Cap difficulty
            if (this.difficultyLevel > 5) {
                this.difficultyLevel = 5;
            }
            
            // Adjust spawn rates based on difficulty
            this.spawnRate.min = Math.max(800 - (this.difficultyLevel - 1) * 100, 300);
            this.spawnRate.max = Math.max(2000 - (this.difficultyLevel - 1) * 200, 800);
            
            // Adjust max enemies based on difficulty
            this.maxEnemies = Math.min(30 + Math.floor((this.difficultyLevel - 1) * 5), 50);
        },
        
        createProjectile: function(x, y, dirX, dirY, speed, damage, range, type) {
            // Create projectile sprite
            let texture;
            switch (type) {
                case 'basic':
                    texture = 'enemy-bullet-1.png';
                    break;
                case 'boss':
                    texture = 'enemy-bullet-2.png';
                    break;
                default:
                    texture = 'enemy-bullet-1.png';
            }
            
            const projectile = new game.Sprite('bullets', texture);
            projectile.anchor.set(0.5, 0.5);
            projectile.position.set(x, y);
            
            // Add properties to projectile
            projectile.velocity = {
                x: dirX * speed,
                y: dirY * speed
            };
            projectile.damage = damage;
            projectile.range = range;
            projectile.distanceTraveled = 0;
            projectile.active = true;
            projectile.type = type;
            
            // Add to projectiles container
            this.projectilesContainer.addChild(projectile);
            
            // Add to projectiles array for tracking
            this.projectiles.push(projectile);
            
            // Create physics body for projectile
            projectile.body = new game.Physics.Body({
                position: {
                    x: x,
                    y: y
                },
                mass: 0.1,
                collisionGroup: game.scene.collisionGroups.enemyProjectile,
                collideAgainst: [
                    game.scene.collisionGroups.player,
                    game.scene.collisionGroups.obstacle
                ]
            });
            
            // Create hitbox
            projectile.body.addShape(new game.Physics.Circle(5));
            
            // Add body to world
            game.scene.world.addBody(projectile.body);
            
            // Link body to projectile
            projectile.body.sprite = projectile;
            
            // Add remove method to projectile
            projectile.remove = function() {
                this.active = false;
                
                // Remove from scene
                this.parent.removeChild(this);
                
                // Remove physics body
                if (this.body) {
                    game.scene.world.removeBody(this.body);
                    this.body = null;
                }
            };
            
            // Add trail effect for boss projectiles
            if (type === 'boss') {
                this.addProjectileTrail(projectile, 0xff0000);
            }
            
            return projectile;
        },
        
        addProjectileTrail: function(projectile, color) {
            // Create trail effect that follows the projectile
            const trail = new game.Emitter({
                textures: ['effects', 'particle.png'],
                position: {
                    x: projectile.position.x,
                    y: projectile.position.y
                },
                life: 200,
                frequency: 10,
                speed: 20,
                scale: 0.5,
                alpha: 0.5,
                rotation: 0,
                blendMode: 'add'
            });
            
            // Set trail color
            trail.tint = color || 0xff0000;
            
            // Add trail to scene
            game.scene.effectsContainer.addChild(trail);
            
            // Update trail position to follow projectile
            const trailUpdater = {
                update: function() {
                    if (projectile.active) {
                        trail.position.x = projectile.position.x;
                        trail.position.y = projectile.position.y;
                    } else {
                        // Remove trail when projectile is removed
                        trail.remove();
                        game.scene.removeObject(this);
                    }
                }
            };
            
            // Add updater to scene objects
            game.scene.addObject(trailUpdater);
        }
    });
    
});