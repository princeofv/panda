/**
 * Boss Enemy
 * Powerful enemy with multiple attack patterns and phases
 */
game.module(
    'game.objects.enemies.enemy-boss'
)
.require(
    'engine.sprite',
    'engine.physics'
)
.body(function() {
    
    game.createClass('EnemyBoss', {
        // Base properties
        speed: game.CONFIG.ENEMY.BOSS.SPEED,
        maxHealth: game.CONFIG.ENEMY.BOSS.HEALTH,
        damage: game.CONFIG.ENEMY.BOSS.DAMAGE,
        score: game.CONFIG.ENEMY.BOSS.SCORE,
        detectionRange: 800,
        attackRange: 500,
        attackCooldown: 3000,
        type: 'boss',
        
        // Boss specific properties
        phases: [
            { healthPercent: 100, attackPattern: 'normal' },
            { healthPercent: 70, attackPattern: 'aggressive' },
            { healthPercent: 40, attackPattern: 'rage' },
            { healthPercent: 20, attackPattern: 'desperate' }
        ],
        currentPhase: 0,
        
        init: function(options) {
            // Store options
            this.x = options.x;
            this.y = options.y;
            this.player = options.player;
            this.projectilesContainer = options.projectilesContainer;
            this.effectsContainer = options.effectsContainer;
            this.difficultyLevel = options.difficultyLevel || 1;
            
            // Apply difficulty scaling
            this.applyDifficultyScaling();
            
            // Create sprite (boss is larger)
            this.sprite = new game.AnimatedSprite('enemy-boss');
            this.sprite.anchor.set(0.5, 0.5);
            this.sprite.scale.set(1.5, 1.5); // Boss is 50% larger
            this.addChild(this.sprite);
            
            // Set up animations
            this.setupAnimations();
            
            // Initialize properties
            this.health = this.maxHealth;
            this.lastAttackTime = 0;
            this.active = true;
            this.alive = true;
            this.direction = {x: 0, y: 0};
            this.attackPattern = this.phases[0].attackPattern;
            
            // Positioning
            this.position.set(this.x, this.y);
            
            // Set up physics
            this.setupPhysics();
            
            // Start with spawn animation
            this.sprite.play('spawn');
            
            // Make boss temporarily invulnerable during spawn
            this.invulnerable = true;
            game.timer.add(3000, function() {
                this.invulnerable = false;
            }.bind(this));
            
            // Add special effects for boss
            this.createBossEffects();
        },
        
        setupAnimations: function() {
            // Add animation sequences
            this.sprite.addAnimation('spawn', [0, 1, 2, 3, 4, 5]);
            this.sprite.addAnimation('idle', [6, 7, 8, 9]);
            this.sprite.addAnimation('move', [10, 11, 12, 13, 14]);
            this.sprite.addAnimation('attack1', [15, 16, 17, 18, 19]);
            this.sprite.addAnimation('attack2', [20, 21, 22, 23, 24]);
            this.sprite.addAnimation('attack3', [25, 26, 27, 28, 29]);
            this.sprite.addAnimation('hit', [30, 31, 32]);
            this.sprite.addAnimation('death', [33, 34, 35, 36, 37, 38, 39, 40]);
            
            // Animation speed
            this.sprite.animationSpeed = 0.1;
            
            // Set animation callbacks
            this.sprite.onAnimationComplete = this.onAnimationComplete.bind(this);
        },
        
        setupPhysics: function() {
            // Create physics body
            this.body = new game.Physics.Body({
                position: {
                    x: this.position.x,
                    y: this.position.y
                },
                mass: 5, // Boss is heavier
                collisionGroup: game.scene.collisionGroups.enemy,
                collideAgainst: [
                    game.scene.collisionGroups.player,
                    game.scene.collisionGroups.playerProjectile,
                    game.scene.collisionGroups.obstacle
                ]
            });
            
            // Create hitbox (circle shape, larger than regular enemies)
            this.body.addShape(new game.Physics.Circle(35));
            
            // Add body to world
            game.scene.world.addBody(this.body);
            
            // Link body to sprite
            this.body.sprite = this;
            
            // Add contact damage property
            this.contactDamage = this.damage;
        },
        
        applyDifficultyScaling: function() {
            // Scale properties based on difficulty level
            this.maxHealth = Math.ceil(game.CONFIG.ENEMY.BOSS.HEALTH * this.difficultyLevel);
            this.damage = Math.ceil(game.CONFIG.ENEMY.BOSS.DAMAGE * this.difficultyLevel);
            this.speed = game.CONFIG.ENEMY.BOSS.SPEED * (1 + (this.difficultyLevel - 1) * 0.1);
            this.score = Math.ceil(game.CONFIG.ENEMY.BOSS.SCORE * this.difficultyLevel);
        },
        
        createBossEffects: function() {
            // Create aura effect
            this.aura = new game.Emitter({
                textures: ['effects', 'particle.png'],
                position: {
                    x: 0,
                    y: 0
                },
                life: 500,
                frequency: 100,
                speed: 50,
                scale: 0.8,
                alpha: 0.5,
                rotation: 0,
                blendMode: 'add',
                amount: 5
            });
            
            // Set aura color based on current phase
            this.updateAuraColor();
            
            // Add aura to boss
            this.addChild(this.aura);
            
            // Start emitting particles
            this.aura.emit = true;
        },
        
        update: function() {
            // Skip update if not active
            if (!this.active) return;
            
            // Skip AI if dead
            if (!this.alive) return;
            
            // Update position from physics body
            this.position.x = this.body.position.x;
            this.position.y = this.body.position.y;
            
            // Check for phase transition
            this.checkPhaseTransition();
            
            // AI logic to position and attack player
            this.updateAI();
            
            // Update animation
            this.updateAnimation();
            
            // Update aura effect
            if (this.aura) {
                this.aura.update();
            }
        },
        
        checkPhaseTransition: function() {
            // Calculate current health percentage
            const healthPercent = (this.health / this.maxHealth) * 100;
            
            // Check if we should transition to next phase
            if (this.currentPhase < this.phases.length - 1 && 
                healthPercent <= this.phases[this.currentPhase + 1].healthPercent) {
                
                // Move to next phase
                this.currentPhase++;
                this.attackPattern = this.phases[this.currentPhase].attackPattern;
                
                // Create phase transition effect
                this.createPhaseTransitionEffect();
                
                // Update aura color
                this.updateAuraColor();
                
                // Play transition sound
                game.audio.playSound('sfx-boss');
            }
        },
        
        createPhaseTransitionEffect: function() {
            // Create shockwave effect
            new game.Effect.Shockwave(
                this.position.x,
                this.position.y,
                this.effectsContainer
            );
            
            // Screen shake effect
            game.scene.camera.shake(10, 500);
            
            // Temporary invulnerability
            this.invulnerable = true;
            game.timer.add(1000, function() {
                this.invulnerable = false;
            }.bind(this));
        },
        
        updateAuraColor: function() {
            // Update aura color based on current phase
            let color;
            switch(this.currentPhase) {
                case 0: color = 0x0000ff; break; // Blue
                case 1: color = 0x00ffff; break; // Cyan
                case 2: color = 0xff00ff; break; // Magenta
                case 3: color = 0xff0000; break; // Red
                default: color = 0xffffff;
            }
            
            if (this.aura) {
                this.aura.tint = color;
            }
        },
        
        updateAI: function() {
            // Get distance to player
            const dx = this.player.sprite.position.x - this.position.x;
            const dy = this.player.sprite.position.y - this.position.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            // Calculate direction to player
            this.direction.x = dx / distance;
            this.direction.y = dy / distance;
            
            // Update sprite direction to face player
            if (this.direction.x !== 0) {
                this.sprite.scale.x = (this.direction.x > 0 ? 1 : -1) * 1.5; // Maintain larger size
            }
            
            // Movement and attack strategy based on current phase/pattern
            switch(this.attackPattern) {
                case 'normal':
                    this.normalBehavior(distance);
                    break;
                case 'aggressive':
                    this.aggressiveBehavior(distance);
                    break;
                case 'rage':
                    this.rageBehavior(distance);
                    break;
                case 'desperate':
                    this.desperateBehavior(distance);
                    break;
            }
        },
        
        normalBehavior: function(distance) {
            // Standard boss behavior
            // Move towards player when too far, maintain medium distance
            
            if (distance > this.attackRange * 0.8) {
                // Move towards player
                this.body.velocity.x = this.direction.x * this.speed;
                this.body.velocity.y = this.direction.y * this.speed;
            } else if (distance < this.attackRange * 0.4) {
                // Move away from player if too close
                this.body.velocity.x = -this.direction.x * this.speed * 0.5;
                this.body.velocity.y = -this.direction.y * this.speed * 0.5;
            } else {
                // In good range, slow movement in random directions
                this.body.velocity.x = (Math.random() - 0.5) * this.speed * 0.3;
                this.body.velocity.y = (Math.random() - 0.5) * this.speed * 0.3;
            }
            
            // Attack if cooldown expired
            if (distance <= this.attackRange) {
                const currentTime = game.system.now;
                if (currentTime - this.lastAttackTime >= this.attackCooldown) {
                    // Standard attack
                    this.attack(1);
                }
            }
        },
        
        aggressiveBehavior: function(distance) {
            // More aggressive behavior
            // Faster movement, more frequent attacks
            
            if (distance > this.attackRange * 0.6) {
                // Move towards player faster
                this.body.velocity.x = this.direction.x * this.speed * 1.2;
                this.body.velocity.y = this.direction.y * this.speed * 1.2;
            } else {
                // Circle around player at medium distance
                const perpX = -this.direction.y;
                const perpY = this.direction.x;
                
                this.body.velocity.x = perpX * this.speed;
                this.body.velocity.y = perpY * this.speed;
            }
            
            // Attack more frequently
            if (distance <= this.attackRange) {
                const currentTime = game.system.now;
                if (currentTime - this.lastAttackTime >= this.attackCooldown * 0.8) {
                    // Choose attack type based on distance
                    if (distance < this.attackRange * 0.5) {
                        this.attack(2); // Close range attack
                    } else {
                        this.attack(1); // Standard attack
                    }
                }
            }
        },
        
        rageBehavior: function(distance) {
            // Rage behavior
            // Very aggressive, mixed attack patterns
            
            // Charge directly at player
            this.body.velocity.x = this.direction.x * this.speed * 1.5;
            this.body.velocity.y = this.direction.y * this.speed * 1.5;
            
            // Attack very frequently
            if (distance <= this.attackRange * 1.2) {
                const currentTime = game.system.now;
                if (currentTime - this.lastAttackTime >= this.attackCooldown * 0.6) {
                    // Choose attack type based on random value
                    const attackType = Math.random() < 0.7 ? 2 : 3;
                    this.attack(attackType);
                }
            }
        },
        
        desperateBehavior: function(distance) {
            // Desperate behavior
            // Erratic movement, powerful attacks
            
            // Erratic movement
            if (Math.random() < 0.05) {
                // Occasionally dash in random direction
                const angle = Math.random() * Math.PI * 2;
                this.body.velocity.x = Math.cos(angle) * this.speed * 2;
                this.body.velocity.y = Math.sin(angle) * this.speed * 2;
            } else if (distance > this.attackRange * 0.3) {
                // Move towards player very quickly
                this.body.velocity.x = this.direction.x * this.speed * 1.8;
                this.body.velocity.y = this.direction.y * this.speed * 1.8;
            }
            
            // Attack very frequently with powerful attacks
            const currentTime = game.system.now;
            if (currentTime - this.lastAttackTime >= this.attackCooldown * 0.5) {
                this.attack(3); // Ultimate attack
            }
        },
        
        updateAnimation: function() {
            // Skip if death animation is playing
            if (this.sprite.currentAnimation === 'death' && this.sprite.playing) {
                return;
            }
            
            // Skip if spawn animation is still playing
            if (this.sprite.currentAnimation === 'spawn' && this.sprite.playing) {
                return;
            }
            
            // Determine animation based on state and velocity
            if (this.body.velocity.x !== 0 || this.body.velocity.y !== 0) {
                if (this.sprite.currentAnimation !== 'move' && 
                    !this.sprite.currentAnimation.startsWith('attack') &&
                    this.sprite.currentAnimation !== 'hit') {
                    this.sprite.play('move');
                }
            } else {
                if (this.sprite.currentAnimation !== 'idle' && 
                    !this.sprite.currentAnimation.startsWith('attack') &&
                    this.sprite.currentAnimation !== 'hit') {
                    this.sprite.play('idle');
                }
            }
        },
        
        attack: function(attackType) {
            // Default to attack type 1 if not specified
            attackType = attackType || 1;
            
            // Play appropriate attack animation
            this.sprite.play('attack' + attackType);
            
            // Set last attack time
            this.lastAttackTime = game.system.now;
            
            // Execute attack based on type
            switch(attackType) {
                case 1:
                    this.standardAttack();
                    break;
                case 2:
                    this.spreadAttack();
                    break;
                case 3:
                    this.ultimateAttack();
                    break;
            }
            
            // Play attack sound
            game.audio.playSound('sfx-boss');
        },
        
        standardAttack: function() {
            // Standard projectile attack (3-5 projectiles in a line)
            const projectileCount = 3 + this.currentPhase;
            const spreadAngle = 20;
            
            // Calculate base angle from aim direction
            const baseAngle = Math.atan2(this.direction.y, this.direction.x);
            
            // Fire projectiles
            for (let i = 0; i < projectileCount; i++) {
                // Calculate spread angle
                const angleOffset = (i / (projectileCount - 1) - 0.5) * 2 * (spreadAngle * Math.PI / 180);
                const angle = baseAngle + angleOffset;
                
                // Calculate direction from angle
                const dirX = Math.cos(angle);
                const dirY = Math.sin(angle);
                
                // Create projectile
                game.scene.enemyManager.createProjectile(
                    this.position.x + dirX * 40,
                    this.position.y + dirY * 40,
                    dirX,
                    dirY,
                    200,
                    this.damage,
                    this.attackRange,
                    'boss'
                );
            }
            
            // Create muzzle flash effect
            new game.Effect.MuzzleFlash(
                this.position.x + this.direction.x * 40,
                this.position.y + this.direction.y * 40,
                this.direction.x,
                this.direction.y,
                this.effectsContainer
            );
        },
        
        spreadAttack: function() {
            // Circular spread of projectiles
            const projectileCount = 8 + this.currentPhase * 2;
            
            // Fire projectiles in all directions
            for (let i = 0; i < projectileCount; i++) {
                // Calculate angle
                const angle = (i / projectileCount) * Math.PI * 2;
                
                // Calculate direction from angle
                const dirX = Math.cos(angle);
                const dirY = Math.sin(angle);
                
                // Create projectile
                game.scene.enemyManager.createProjectile(
                    this.position.x + dirX * 40,
                    this.position.y + dirY * 40,
                    dirX,
                    dirY,
                    150,
                    this.damage * 0.8,
                    this.attackRange * 0.8,
                    'boss'
                );
            }
            
            // Create explosion effect
            new game.Effect.Explosion(
                this.position.x,
                this.position.y,
                this.effectsContainer
            );
        },
        
        ultimateAttack: function() {
            // Ultimate attack - combination of attacks and screen shake
            
            // First, do a spread attack
            this.spreadAttack();
            
            // Then, launch homing projectiles
            const homingCount = 3 + this.currentPhase;
            
            // Create delayed homing projectiles
            for (let i = 0; i < homingCount; i++) {
                game.timer.add(i * 300, function() {
                    if (!this.alive) return;
                    
                    // Calculate direction to player
                    const dx = this.player.sprite.position.x - this.position.x;
                    const dy = this.player.sprite.position.y - this.position.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    
                    const dirX = dx / distance;
                    const dirY = dy / distance;
                    
                    // Create homing projectile
                    game.scene.enemyManager.createProjectile(
                        this.position.x + dirX * 40,
                        this.position.y + dirY * 40,
                        dirX,
                        dirY,
                        300,
                        this.damage * 1.5,
                        this.attackRange * 1.2,
                        'boss'
                    );
                    
                    // Create muzzle flash effect
                    new game.Effect.MuzzleFlash(
                        this.position.x + dirX * 40,
                        this.position.y + dirY * 40,
                        dirX,
                        dirY,
                        this.effectsContainer
                    );
                }.bind(this));
            }
            
            // Screen shake effect
            game.scene.camera.shake(8, 500);
        },
        
        takeDamage: function(amount) {
            // Skip if invulnerable or already dead
            if (this.invulnerable || !this.alive) return false;
            
            // Apply damage
            this.health -= amount;
            
            // Create damage number
            new game.Effect.FloatingText(
                this.position.x,
                this.position.y - 50,
                '-' + amount,
                this.effectsContainer,
                0xff0000
            );
            
            // Check if dead
            if (this.health <= 0) {
                this.die();
                return true;
            }
            
            // Play hit animation and sound
            if (!this.sprite.currentAnimation.startsWith('attack')) {
                this.sprite.play('hit');
            }
            game.audio.playSound('sfx-hit');
            
            // Small knockback effect
            const knockback = 3;
            this.body.velocity.x -= this.direction.x * knockback;
            this.body.velocity.y -= this.direction.y * knockback;
            
            return false;
        },
        
        die: function() {
            // Already dead
            if (!this.alive) return;
            
            this.alive = false;
            this.health = 0;
            
            // Stop movement
            this.body.velocity.x = 0;
            this.body.velocity.y = 0;
            
            // Play death animation
            this.sprite.play('death');
            this.sprite.loop = false;
            
            // Stop aura effect
            if (this.aura) {
                this.aura.emit = false;
            }
            
            // Remove collision
            game.scene.world.removeBody(this.body);
            this.body = null;
            
            // Create death effects
            this.createDeathEffects();
            
            // Play death sound
            game.audio.playSound('sfx-explosion');
            
            // Change back to normal music
            game.timer.add(2000, function() {
                game.audio.playMusic('music-game', true);
            });
            
            // Remove after animation completes
            game.timer.add(3000, this.remove.bind(this));
        },
        
        createDeathEffects: function() {
            // Create multiple explosion effects
            for (let i = 0; i < 5; i++) {
                game.timer.add(i * 300, function() {
                    const offsetX = (Math.random() - 0.5) * 80;
                    const offsetY = (Math.random() - 0.5) * 80;
                    
                    new game.Effect.Explosion(
                        this.position.x + offsetX,
                        this.position.y + offsetY,
                        this.effectsContainer
                    );
                }.bind(this));
            }
            
            // Create shockwave
            new game.Effect.Shockwave(
                this.position.x,
                this.position.y,
                this.effectsContainer
            );
            
            // Screen shake
            game.scene.camera.shake(15, 1000);
            
            // Spawn multiple pickups
            for (let i = 0; i < 5; i++) {
                const offsetX = (Math.random() - 0.5) * 100;
                const offsetY = (Math.random() - 0.5) * 100;
                
                const pickupTypes = ['health', 'shield', 'weapon', 'score', 'score'];
                const type = pickupTypes[Math.floor(Math.random() * pickupTypes.length)];
                
                const pickup = new game.Pickup(
                    this.position.x + offsetX,
                    this.position.y + offsetY,
                    type
                );
                
                game.scene.pickupsContainer.addChild(pickup);
                game.scene.pickups.push(pickup);
            }
        },
        
        remove: function() {
            this.active = false;
            
            // Remove from scene
            if (this.parent) {
                this.parent.removeChild(this);
            }
            
            // Remove physics body if it still exists
            if (this.body) {
                game.scene.world.removeBody(this.body);
                this.body = null;
            }
        },
        
        onAnimationComplete: function(anim) {
            if (anim === 'spawn') {
                // Start normal behavior after spawn animation
                this.sprite.play('idle');
            } else if (anim.startsWith('attack') || anim === 'hit') {
                // Return to previous animation after attack or hit
                if (this.body && (this.body.velocity.x !== 0 || this.body.velocity.y !== 0)) {
                    this.sprite.play('move');
                } else {
                    this.sprite.play('idle');
                }
            }
        }
    });
    
});