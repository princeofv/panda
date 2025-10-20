/**
 * Game Scene
 * Main gameplay scene for Cyber Rogue
 */
game.module(
    'game.scenes.game'
)
.require(
    'engine.scene',
    'engine.physics',
    'game.objects.player.player',
    'game.objects.enemies.enemy-manager',
    'game.objects.weapons.weapon-system',
    'game.objects.effects.effects',
    'game.objects.effects.effects-manager',
    'game.objects.effects.particle-system',
    'game.objects.effects.svg-effects',
    'game.utils.level-generator',
    'game.utils.combo-system',
    'game.utils.camera'
)
.body(function() {
    
    game.createScene('Game', {
        backgroundColor: 0x000000,
        
        init: function() {
            console.log('Game scene initialized');
            
            // Setup game world physics
            this.initPhysics();
            
            // Create game world containers
            this.createContainers();
            
            // Initialize effects manager
            this.initEffects();
            
            // Generate level
            this.generateLevel();
            
            // Create player
            this.createPlayer();
            
            // Create enemy manager
            this.createEnemyManager();
            
            // Create UI
            this.createUI();
            
            // Setup controls
            this.setupControls();
            
            // Initialize combo system
            this.comboSystem = new game.ComboSystem();
            
            // Initialize camera
            this.camera = new game.Camera();
            this.camera.follow(this.player);
            
            // Set up collision handlers
            this.setupCollisions();
            
            // Play game music
            game.audio.playMusic('music-game', true);
            
            // Start the game
            this.startGame();
        },
        
        initPhysics: function() {
            // Initialize physics world with gravity
            game.physics.world = new game.Physics.World(0, 0);
            
            // Create collision groups
            this.collisionGroups = {
                player: game.physics.createCollisionGroup(),
                enemy: game.physics.createCollisionGroup(),
                playerProjectile: game.physics.createCollisionGroup(),
                enemyProjectile: game.physics.createCollisionGroup(),
                obstacle: game.physics.createCollisionGroup(),
                pickup: game.physics.createCollisionGroup()
            };
        },
        
        createContainers: function() {
            // Create main game container
            this.gameContainer = new game.Container();
            
            // Create container for background layers
            this.backgroundContainer = new game.Container();
            this.gameContainer.addChild(this.backgroundContainer);
            
            // Create container for game objects
            this.objectsContainer = new game.Container();
            this.gameContainer.addChild(this.objectsContainer);
            
            // Create separate containers for different objects
            this.obstaclesContainer = new game.Container();
            this.objectsContainer.addChild(this.obstaclesContainer);
            
            this.pickupsContainer = new game.Container();
            this.objectsContainer.addChild(this.pickupsContainer);
            
            this.enemiesContainer = new game.Container();
            this.objectsContainer.addChild(this.enemiesContainer);
            
            this.playerContainer = new game.Container();
            this.objectsContainer.addChild(this.playerContainer);
            
            this.projectilesContainer = new game.Container();
            this.objectsContainer.addChild(this.projectilesContainer);
            
            this.effectsContainer = new game.Container();
            this.objectsContainer.addChild(this.effectsContainer);
            
            // Create UI container that stays fixed on screen
            this.uiContainer = new game.Container();
            
            // Add containers to stage in correct order
            this.stage.addChild(this.gameContainer);
            this.stage.addChild(this.uiContainer);
        },
        
        /**
         * Initialize effects systems
         */
        initEffects: function() {
            // Create effects manager
            this.effectsManager = new game.EffectsManager(this);
            
            // Set as global reference so effects can be created from anywhere
            game.scene.effects = this.effectsManager;
        },
        
        generateLevel: function() {
            // Create level generator
            this.levelGenerator = new game.LevelGenerator();
            
            // Generate level
            this.levelData = this.levelGenerator.generate({
                width: game.CONFIG.LEVEL.WIDTH,
                height: game.CONFIG.LEVEL.HEIGHT,
                obstacleCount: game.CONFIG.LEVEL.OBSTACLE_COUNT,
                powerupCount: game.CONFIG.LEVEL.POWERUP_COUNT
            });
            
            // Create parallax background layers
            this.createBackgroundLayers();
            
            // Create obstacles
            this.createObstacles();
            
            // Create pickups
            this.createPickups();
        },
        
        createBackgroundLayers: function() {
            // Create parallax background layers
            this.bgLayers = [];
            
            for (let i = 1; i <= game.CONFIG.LEVEL.BACKGROUND_LAYERS; i++) {
                const layer = new game.TilingSprite('background-' + i, game.CONFIG.LEVEL.WIDTH, game.CONFIG.LEVEL.HEIGHT);
                layer.speed = (i / game.CONFIG.LEVEL.BACKGROUND_LAYERS) * 0.5;
                this.backgroundContainer.addChild(layer);
                this.bgLayers.push(layer);
            }
        },
        
        createObstacles: function() {
            // Create obstacles from level data
            this.obstacles = [];
            
            this.levelData.obstacles.forEach(obstacleData => {
                const obstacle = new game.Obstacle(obstacleData.x, obstacleData.y, obstacleData.width, obstacleData.height);
                this.obstaclesContainer.addChild(obstacle);
                this.obstacles.push(obstacle);
            });
        },
        
        createPickups: function() {
            // Create pickups from level data
            this.pickups = [];
            
            this.levelData.powerups.forEach(powerupData => {
                const pickup = new game.Pickup(powerupData.x, powerupData.y, powerupData.type);
                this.pickupsContainer.addChild(pickup);
                this.pickups.push(pickup);
            });
        },
        
        createPlayer: function() {
            // Create player at starting position
            const startPosition = this.levelData.playerStart;
            this.player = new game.Player(startPosition.x, startPosition.y);
            this.playerContainer.addChild(this.player);
            
            // Initialize player weapons
            this.player.initWeapons(this.projectilesContainer);
            
            // Add player visual effects
            this.playerTrail = this.effectsManager.createTrailEffect(this.player.sprite, '#00ffff');
            
            // Create teleport-in effect
            this.effectsManager.createTeleportEffect(
                startPosition.x, 
                startPosition.y, 
                '#00ffff'
            );
            
            // Add shield effect when player spawns
            const shield = this.effectsManager.createShieldEffect(
                startPosition.x,
                startPosition.y,
                50,
                '#00ffff'
            );
            
            // Animate shield and remove
            game.tween(shield)
                .to({ position: { y: shield.position.y - 20 } }, 1000)
                .onUpdate(() => {
                    if (this.player && this.player.sprite) {
                        shield.update(this.player.sprite.position.x, this.player.sprite.position.y);
                    }
                })
                .onComplete(() => {
                    shield.destroy();
                })
                .start();
        },
        
        createEnemyManager: function() {
            // Create enemy manager
            this.enemyManager = new game.EnemyManager({
                container: this.enemiesContainer,
                projectilesContainer: this.projectilesContainer,
                effectsContainer: this.effectsContainer,
                player: this.player,
                levelData: this.levelData
            });
        },
        
        createUI: function() {
            // Create UI elements
            
            // Health bar
            this.healthBar = new game.UI.Bar({
                width: 200,
                height: 20,
                fillColor: 0x00ff00,
                borderColor: 0xffffff,
                borderWidth: 2,
                value: 100,
                maxValue: 100
            });
            this.healthBar.position.set(20, 20);
            this.uiContainer.addChild(this.healthBar);
            
            // Shield bar
            this.shieldBar = new game.UI.Bar({
                width: 200,
                height: 10,
                fillColor: 0x00ffff,
                borderColor: 0xffffff,
                borderWidth: 1,
                value: 0,
                maxValue: 50
            });
            this.shieldBar.position.set(20, 45);
            this.uiContainer.addChild(this.shieldBar);
            
            // Score display
            this.scoreText = new game.Text('SCORE: 0', {
                font: 'bold 24px Arial',
                fill: '#ffffff',
                align: 'right'
            });
            this.scoreText.position.set(game.width - 20, 20);
            this.scoreText.anchor.x = 1;
            this.uiContainer.addChild(this.scoreText);
            
            // Combo display
            this.comboText = new game.Text('COMBO x1', {
                font: 'bold 24px Arial',
                fill: '#00ffff',
                align: 'right'
            });
            this.comboText.position.set(game.width - 20, 50);
            this.comboText.anchor.x = 1;
            this.comboText.visible = false;
            this.uiContainer.addChild(this.comboText);
            
            // Weapon indicator
            this.weaponIndicator = new game.Container();
            this.weaponIndicator.position.set(20, game.height - 70);
            this.uiContainer.addChild(this.weaponIndicator);
            
            this.meleeIcon = new game.Sprite('weapons', 'melee-icon.png');
            this.meleeIcon.scale.set(0.5);
            this.weaponIndicator.addChild(this.meleeIcon);
            
            this.rangedIcon = new game.Sprite('weapons', 'ranged-icon.png');
            this.rangedIcon.position.x = 60;
            this.rangedIcon.scale.set(0.5);
            this.rangedIcon.alpha = 0.5;
            this.weaponIndicator.addChild(this.rangedIcon);
            
            // Boss health bar (hidden by default)
            this.bossBar = new game.UI.Bar({
                width: game.width - 100,
                height: 30,
                fillColor: 0xff0000,
                borderColor: 0xffffff,
                borderWidth: 2,
                value: 100,
                maxValue: 100
            });
            this.bossBar.position.set(50, game.height - 40);
            this.bossBar.visible = false;
            this.uiContainer.addChild(this.bossBar);
            
            // Boss text
            this.bossText = new game.Text('BOSS', {
                font: 'bold 24px Arial',
                fill: '#ff0000',
                align: 'center'
            });
            this.bossText.position.set(game.width / 2, game.height - 55);
            this.bossText.anchor.x = 0.5;
            this.bossText.visible = false;
            this.uiContainer.addChild(this.bossText);
        },
        
        setupControls: function() {
            // Set up keyboard controls
            this.keyW = game.keyboard.getKey('W');
            this.keyA = game.keyboard.getKey('A');
            this.keyS = game.keyboard.getKey('S');
            this.keyD = game.keyboard.getKey('D');
            this.keySpace = game.keyboard.getKey('SPACE');
            this.keyShift = game.keyboard.getKey('SHIFT');
            this.key1 = game.keyboard.getKey('1');
            this.key2 = game.keyboard.getKey('2');
            this.keyQ = game.keyboard.getKey('Q');
            this.keyE = game.keyboard.getKey('E');
            this.keyEscape = game.keyboard.getKey('ESC');
            
            // Mobile controls (if on mobile device)
            if (game.device.mobile) {
                this.createMobileControls();
            }
            
            // Mouse controls for aiming and shooting
            this.stage.mousemove = this.onMouseMove.bind(this);
            this.stage.mousedown = this.onMouseDown.bind(this);
            this.stage.mouseup = this.onMouseUp.bind(this);
        },
        
        createMobileControls: function() {
            // Create virtual joystick for movement
            this.joystick = new game.UI.Joystick({
                radius: 50,
                inner: {
                    radius: 20,
                    color: 0x00ffff,
                    alpha: 0.8
                },
                outer: {
                    radius: 50,
                    color: 0x000000,
                    alpha: 0.5
                }
            });
            this.joystick.position.set(100, game.height - 100);
            this.uiContainer.addChild(this.joystick);
            
            // Create attack buttons
            this.meleeButton = new game.UI.Button({
                width: 60,
                height: 60,
                color: 0xff0000,
                text: 'M',
                callback: () => this.player.attack('melee')
            });
            this.meleeButton.position.set(game.width - 140, game.height - 100);
            this.uiContainer.addChild(this.meleeButton);
            
            this.rangedButton = new game.UI.Button({
                width: 60,
                height: 60,
                color: 0x0000ff,
                text: 'R',
                callback: () => this.player.attack('ranged')
            });
            this.rangedButton.position.set(game.width - 70, game.height - 100);
            this.uiContainer.addChild(this.rangedButton);
            
            // Create dash button
            this.dashButton = new game.UI.Button({
                width: 60,
                height: 60,
                color: 0x00ff00,
                text: 'D',
                callback: () => this.player.dash()
            });
            this.dashButton.position.set(game.width - 70, game.height - 170);
            this.uiContainer.addChild(this.dashButton);
        },
        
        setupCollisions: function() {
            // Player collision handling
            game.physics.collide(this.player.body, this.obstacles, this.handlePlayerObstacleCollision, null, this);
            game.physics.collide(this.player.body, this.pickups, this.handlePlayerPickupCollision, null, this);
            game.physics.collide(this.player.body, this.enemyManager.enemies, this.handlePlayerEnemyCollision, null, this);
            
            // Enemy collision handling
            game.physics.collide(this.enemyManager.enemies, this.obstacles, this.handleEnemyObstacleCollision, null, this);
            
            // Projectile collision handling
            game.physics.collide(this.player.weapons.projectiles, this.obstacles, this.handleProjectileObstacleCollision, null, this);
            game.physics.collide(this.player.weapons.projectiles, this.enemyManager.enemies, this.handleProjectileEnemyCollision, null, this);
            game.physics.collide(this.enemyManager.projectiles, this.obstacles, this.handleProjectileObstacleCollision, null, this);
            game.physics.collide(this.enemyManager.projectiles, this.player.body, this.handleEnemyProjectilePlayerCollision, null, this);
        },
        
        startGame: function() {
            // Reset game variables
            this.score = 0;
            this.combo = 1;
            
            // Start spawning enemies
            this.enemyManager.startSpawning();
            
            // Start boss timer
            this.bossTimer = game.timer.add(game.CONFIG.ENEMY.BOSS.SPAWN_INTERVAL, this.spawnBoss.bind(this));
        },
        
        update: function() {
            // Process player input
            this.processInput();
            
            // Update player
            this.player.update();
            
            // Update enemy manager
            this.enemyManager.update();
            
            // Update combo system
            this.comboSystem.update();
            
            // Update camera
            this.camera.update();
            
            // Update UI
            this.updateUI();
            
            // Update parallax background
            this.updateBackground();
            
            // Update player trail effect position
            if (this.playerTrail && this.player.sprite) {
                // Only show trail when player is moving
                const isMoving = this.player.isMoving();
                this.playerTrail.emit = isMoving;
                
                // If player is dashing, create dash effect
                if (this.player.isDashing && !this.player.lastDashing) {
                    this.effectsManager.createDashEffect(
                        this.player.sprite.position.x,
                        this.player.sprite.position.y,
                        this.player.direction.x,
                        this.player.direction.y
                    );
                }
                this.player.lastDashing = this.player.isDashing;
            }
            
            // Check game over condition
            if (this.player.health <= 0) {
                this.gameOver();
            }
            
            // Check for pause
            if (this.keyEscape.pressed) {
                this.pauseGame();
            }
        },
        
        processInput: function() {
            // Movement input
            let dx = 0;
            let dy = 0;
            
            if (this.keyW.down) dy -= 1;
            if (this.keyA.down) dx -= 1;
            if (this.keyS.down) dy += 1;
            if (this.keyD.down) dx += 1;
            
            // Mobile joystick input
            if (game.device.mobile && this.joystick.active) {
                dx = this.joystick.value.x;
                dy = this.joystick.value.y;
            }
            
            // Normalize diagonal movement
            if (dx !== 0 && dy !== 0) {
                const length = Math.sqrt(dx * dx + dy * dy);
                dx /= length;
                dy /= length;
            }
            
            // Apply movement
            this.player.move(dx, dy);
            
            // Weapon switching
            if (this.key1.pressed) {
                this.player.switchWeapon('melee');
                this.updateWeaponIndicator('melee');
            }
            
            if (this.key2.pressed) {
                this.player.switchWeapon('ranged');
                this.updateWeaponIndicator('ranged');
            }
            
            // Attack input
            if (game.device.desktop && game.mouse.pressed) {
                this.player.attack(this.player.currentWeapon);
            }
            
            // Special abilities
            if (this.keySpace.pressed || this.keyShift.pressed) {
                this.player.dash();
            }
            
            if (this.keyQ.pressed) {
                this.player.useSkill(1);
            }
            
            if (this.keyE.pressed) {
                this.player.useSkill(2);
            }
        },
        
        updateUI: function() {
            // Update health bar
            this.healthBar.value = this.player.health;
            
            // Update shield bar
            this.shieldBar.value = this.player.shield;
            
            // Update score text
            this.scoreText.text = 'SCORE: ' + this.score;
            
            // Update combo text
            if (this.comboSystem.combo > 1) {
                this.comboText.visible = true;
                this.comboText.text = 'COMBO x' + this.comboSystem.combo;
                this.comboText.style.fill = this.getComboColor(this.comboSystem.combo);
            } else {
                this.comboText.visible = false;
            }
            
            // Update boss health bar if boss is active
            if (this.enemyManager.boss && this.enemyManager.boss.alive) {
                this.bossBar.visible = true;
                this.bossText.visible = true;
                this.bossBar.value = this.enemyManager.boss.health;
                this.bossBar.maxValue = this.enemyManager.boss.maxHealth;
            } else {
                this.bossBar.visible = false;
                this.bossText.visible = false;
            }
        },
        
        updateBackground: function() {
            // Update parallax background layers based on camera position
            const cameraPos = this.camera.position;
            
            this.bgLayers.forEach((layer, i) => {
                const parallaxFactor = (i + 1) / this.bgLayers.length;
                layer.tilePosition.x = -cameraPos.x * parallaxFactor * 0.5;
                layer.tilePosition.y = -cameraPos.y * parallaxFactor * 0.2;
            });
        },
        
        updateWeaponIndicator: function(weaponType) {
            if (weaponType === 'melee') {
                this.meleeIcon.alpha = 1;
                this.rangedIcon.alpha = 0.5;
            } else {
                this.meleeIcon.alpha = 0.5;
                this.rangedIcon.alpha = 1;
            }
        },
        
        onMouseMove: function(event) {
            // Calculate aim direction for player
            if (game.device.desktop) {
                const mousePos = game.mouse.position;
                const worldPos = this.camera.screenToWorld(mousePos.x, mousePos.y);
                this.player.aim(worldPos.x, worldPos.y);
            }
        },
        
        onMouseDown: function(event) {
            // Handle attack on mouse down
            if (game.device.desktop) {
                this.player.attack(this.player.currentWeapon);
            }
        },
        
        onMouseUp: function(event) {
            // Stop continuous attacks if needed
            if (game.device.desktop) {
                // For continuous weapon types
            }
        },
        
        handlePlayerObstacleCollision: function(playerBody, obstacle) {
            // Handle collision between player and obstacles
            // This is handled by the physics system
        },
        
        handlePlayerPickupCollision: function(playerBody, pickup) {
            // Handle player collecting pickups
            const pickupType = pickup.type;
            
            switch (pickupType) {
                case 'health':
                    this.player.health = Math.min(this.player.health + 25, game.CONFIG.PLAYER.MAX_HEALTH);
                    break;
                case 'shield':
                    this.player.shield = Math.min(this.player.shield + 25, game.CONFIG.PLAYER.MAX_SHIELD);
                    break;
                case 'weapon':
                    // Upgrade current weapon
                    this.player.upgradeWeapon(this.player.currentWeapon);
                    break;
                case 'score':
                    this.addScore(500);
                    break;
            }
            
            // Play pickup sound
            game.audio.playSound('sfx-powerup');
            
            // Remove pickup
            pickup.remove();
            const index = this.pickups.indexOf(pickup);
            if (index !== -1) {
                this.pickups.splice(index, 1);
            }
        },
        
        handlePlayerEnemyCollision: function(playerBody, enemy) {
            // Handle collision between player and enemy
            if (!this.player.invulnerable) {
                const damage = enemy.contactDamage;
                this.player.takeDamage(damage);
                
                // Reset combo on taking damage
                this.comboSystem.resetCombo();
            }
        },
        
        handleEnemyObstacleCollision: function(enemy, obstacle) {
            // Handle collision between enemies and obstacles
            // This is handled by the physics system
        },
        
        handleProjectileObstacleCollision: function(projectile, obstacle) {
            // Create impact effect
            new game.Effect.Impact(
                projectile.position.x,
                projectile.position.y,
                this.effectsContainer
            );
            
            // Remove projectile
            projectile.remove();
        },
        
        handleProjectileEnemyCollision: function(projectile, enemy) {
            // Calculate damage with combo multiplier
            const baseDamage = projectile.damage;
            const comboMultiplier = this.comboSystem.getMultiplier();
            const totalDamage = Math.round(baseDamage * comboMultiplier);
            
            // Apply damage to enemy
            const killed = enemy.takeDamage(totalDamage);
            
            // Create hit effect
            new game.Effect.Hit(
                projectile.position.x,
                projectile.position.y,
                this.effectsContainer
            );
            
            // If enemy killed
            if (killed) {
                // Add score based on enemy type and combo
                this.addScore(enemy.score * comboMultiplier);
                
                // Increment combo
                this.comboSystem.incrementCombo();
                
                // Create explosion effect
                new game.Effect.Explosion(
                    enemy.position.x,
                    enemy.position.y,
                    this.effectsContainer
                );
                
                // Chance to spawn pickup
                this.trySpawnPickup(enemy.position.x, enemy.position.y);
            }
            
            // Remove projectile
            projectile.remove();
        },
        
        handleEnemyProjectilePlayerCollision: function(projectile, playerBody) {
            // Handle enemy projectile hitting player
            if (!this.player.invulnerable) {
                this.player.takeDamage(projectile.damage);
                
                // Reset combo on taking damage
                this.comboSystem.resetCombo();
                
                // Create hit effect
                new game.Effect.Hit(
                    projectile.position.x,
                    projectile.position.y,
                    this.effectsContainer
                );
            }
            
            // Remove projectile
            projectile.remove();
        },
        
        addScore: function(points) {
            // Add score
            this.score += points;
            
            // Create floating score text
            new game.Effect.FloatingText(
                this.player.position.x,
                this.player.position.y - 50,
                '+' + points,
                this.effectsContainer
            );
        },
        
        getComboColor: function(combo) {
            // Return color based on combo level
            if (combo >= 20) return '#ff00ff';
            if (combo >= 10) return '#ff0000';
            if (combo >= 5) return '#ffff00';
            return '#00ffff';
        },
        
        trySpawnPickup: function(x, y) {
            // Chance to spawn pickup based on random value
            const random = Math.random();
            
            if (random < 0.1) {
                const pickupTypes = ['health', 'shield', 'weapon', 'score'];
                const type = pickupTypes[Math.floor(Math.random() * pickupTypes.length)];
                
                const pickup = new game.Pickup(x, y, type);
                this.pickupsContainer.addChild(pickup);
                this.pickups.push(pickup);
            }
        },
        
        spawnBoss: function() {
            // Spawn boss
            this.enemyManager.spawnBoss();
            
            // Change music to boss music
            game.audio.playMusic('music-boss', true);
        },
        
        pauseGame: function() {
            // Implement pause menu
            // For now, just log that game is paused
            console.log('Game paused');
        },
        
        gameOver: function() {
            // Save score
            this.saveScore();
            
            // Go to game over screen
            game.system.setScene('GameOver', {
                score: this.score,
                highScore: this.highScore
            });
        },
        
        saveScore: function() {
            // Get current high score
            const storage = game.storage.get('highScore') || 0;
            
            // Check if we have a new high score
            this.highScore = Math.max(storage, this.score);
            
            // Save high score
            game.storage.set('highScore', this.highScore);
            
            // Update leaderboard
            this.updateLeaderboard();
        },
        
        updateLeaderboard: function() {
            // Get current leaderboard
            let leaderboard = game.storage.get('leaderboard') || [];
            
            // Add new score with date
            leaderboard.push({
                score: this.score,
                date: Date.now()
            });
            
            // Sort leaderboard by score (highest first)
            leaderboard.sort((a, b) => b.score - a.score);
            
            // Keep only top 10 scores
            leaderboard = leaderboard.slice(0, 10);
            
            // Save leaderboard
            game.storage.set('leaderboard', leaderboard);
        }
    });
    
});