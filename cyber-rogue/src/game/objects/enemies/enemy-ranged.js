/**
 * Ranged Enemy
 * Enemy that attacks from distance with projectiles
 */
game.module(
    'game.objects.enemies.enemy-ranged'
)
.require(
    'engine.sprite',
    'engine.physics'
)
.body(function() {
    
    game.createClass('EnemyRanged', {
        // Base properties
        speed: game.CONFIG.ENEMY.RANGED.SPEED,
        maxHealth: game.CONFIG.ENEMY.RANGED.HEALTH,
        damage: game.CONFIG.ENEMY.RANGED.DAMAGE,
        score: game.CONFIG.ENEMY.RANGED.SCORE,
        detectionRange: 600,
        preferredRange: 300,
        attackRange: 400,
        attackCooldown: 2000,
        projectileSpeed: game.CONFIG.ENEMY.RANGED.PROJECTILE_SPEED,
        type: 'ranged',
        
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
            
            // Create sprite
            this.sprite = new game.AnimatedSprite('enemy-ranged');
            this.sprite.anchor.set(0.5, 0.5);
            this.addChild(this.sprite);
            
            // Set up animations
            this.setupAnimations();
            
            // Initialize properties
            this.health = this.maxHealth;
            this.lastAttackTime = 0;
            this.active = true;
            this.alive = true;
            this.direction = {x: 0, y: 0};
            
            // Positioning
            this.position.set(this.x, this.y);
            
            // Set up physics
            this.setupPhysics();
            
            // Start with idle animation
            this.sprite.play('idle');
        },
        
        setupAnimations: function() {
            // Add animation sequences
            this.sprite.addAnimation('idle', [0, 1, 2, 3]);
            this.sprite.addAnimation('move', [4, 5, 6, 7, 8]);
            this.sprite.addAnimation('attack', [9, 10, 11, 12, 13]);
            this.sprite.addAnimation('hit', [14, 15, 16]);
            this.sprite.addAnimation('death', [17, 18, 19, 20, 21]);
            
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
                mass: 1,
                collisionGroup: game.scene.collisionGroups.enemy,
                collideAgainst: [
                    game.scene.collisionGroups.player,
                    game.scene.collisionGroups.playerProjectile,
                    game.scene.collisionGroups.obstacle
                ]
            });
            
            // Create hitbox (circle shape)
            this.body.addShape(new game.Physics.Circle(20));
            
            // Add body to world
            game.scene.world.addBody(this.body);
            
            // Link body to sprite
            this.body.sprite = this;
            
            // Add contact damage property
            this.contactDamage = this.damage / 2; // Less contact damage than basic enemies
        },
        
        applyDifficultyScaling: function() {
            // Scale properties based on difficulty level
            this.maxHealth = Math.ceil(game.CONFIG.ENEMY.RANGED.HEALTH * this.difficultyLevel);
            this.damage = Math.ceil(game.CONFIG.ENEMY.RANGED.DAMAGE * this.difficultyLevel);
            this.speed = game.CONFIG.ENEMY.RANGED.SPEED * (1 + (this.difficultyLevel - 1) * 0.1);
            this.score = Math.ceil(game.CONFIG.ENEMY.RANGED.SCORE * this.difficultyLevel);
            this.projectileSpeed = game.CONFIG.ENEMY.RANGED.PROJECTILE_SPEED * 
                (1 + (this.difficultyLevel - 1) * 0.1);
                
            // Higher difficulties get faster attack cooldown
            this.attackCooldown = Math.max(2000 - (this.difficultyLevel - 1) * 200, 1000);
            
            // Higher difficulties get multiple projectiles
            if (this.difficultyLevel >= 3) {
                this.projectileCount = 3;
                this.spreadAngle = 15; // degrees
            } else {
                this.projectileCount = 1;
                this.spreadAngle = 0;
            }
        },
        
        update: function() {
            // Skip update if not active
            if (!this.active) return;
            
            // Skip AI if dead
            if (!this.alive) return;
            
            // Update position from physics body
            this.position.x = this.body.position.x;
            this.position.y = this.body.position.y;
            
            // AI logic to position and attack player
            this.updateAI();
            
            // Update animation
            this.updateAnimation();
        },
        
        updateAI: function() {
            // Get distance to player
            const dx = this.player.sprite.position.x - this.position.x;
            const dy = this.player.sprite.position.y - this.position.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            // Calculate direction to player
            this.direction.x = dx / distance;
            this.direction.y = dy / distance;
            
            // Check if player is within detection range
            if (distance <= this.detectionRange) {
                // Update sprite direction to face player
                if (this.direction.x !== 0) {
                    this.sprite.scale.x = this.direction.x > 0 ? 1 : -1;
                }
                
                // Position management
                if (distance < this.preferredRange * 0.8) {
                    // Too close, move away from player
                    this.body.velocity.x = -this.direction.x * this.speed;
                    this.body.velocity.y = -this.direction.y * this.speed;
                } else if (distance > this.preferredRange * 1.2) {
                    // Too far, move towards player
                    this.body.velocity.x = this.direction.x * this.speed;
                    this.body.velocity.y = this.direction.y * this.speed;
                } else {
                    // In preferred range, stop moving
                    this.body.velocity.x = 0;
                    this.body.velocity.y = 0;
                }
                
                // Attack player if in range and cooldown expired
                if (distance <= this.attackRange) {
                    const currentTime = game.system.now;
                    if (currentTime - this.lastAttackTime >= this.attackCooldown) {
                        this.attack();
                    }
                }
            } else {
                // Player out of range, stop moving
                this.body.velocity.x = 0;
                this.body.velocity.y = 0;
            }
        },
        
        updateAnimation: function() {
            // Skip if death animation is playing
            if (this.sprite.currentAnimation === 'death' && this.sprite.playing) {
                return;
            }
            
            // Determine animation based on state and velocity
            if (this.body.velocity.x !== 0 || this.body.velocity.y !== 0) {
                if (this.sprite.currentAnimation !== 'move' && 
                    this.sprite.currentAnimation !== 'attack' &&
                    this.sprite.currentAnimation !== 'hit') {
                    this.sprite.play('move');
                }
            } else {
                if (this.sprite.currentAnimation !== 'idle' && 
                    this.sprite.currentAnimation !== 'attack' &&
                    this.sprite.currentAnimation !== 'hit') {
                    this.sprite.play('idle');
                }
            }
        },
        
        attack: function() {
            // Play attack animation
            this.sprite.play('attack');
            
            // Set last attack time
            this.lastAttackTime = game.system.now;
            
            // Determine number of projectiles to fire
            const projectileCount = this.projectileCount || 1;
            const spreadAngle = this.spreadAngle || 0;
            
            // Calculate base angle from aim direction
            const baseAngle = Math.atan2(this.direction.y, this.direction.x);
            
            // Fire projectiles
            for (let i = 0; i < projectileCount; i++) {
                // Calculate spread angle for multiple projectiles
                let angle = baseAngle;
                if (projectileCount > 1) {
                    // Distribute projectiles evenly within spread angle
                    const angleOffset = (i / (projectileCount - 1) - 0.5) * 2 * (spreadAngle * Math.PI / 180);
                    angle += angleOffset;
                }
                
                // Calculate direction from angle
                const dirX = Math.cos(angle);
                const dirY = Math.sin(angle);
                
                // Create projectile
                game.scene.enemyManager.createProjectile(
                    this.position.x + dirX * 30, // Offset from enemy center
                    this.position.y + dirY * 30,
                    dirX,
                    dirY,
                    this.projectileSpeed,
                    this.damage,
                    this.attackRange,
                    'basic'
                );
            }
            
            // Play sound effect
            game.audio.playSound('sfx-shoot');
            
            // Create muzzle flash effect
            new game.Effect.MuzzleFlash(
                this.position.x + this.direction.x * 30,
                this.position.y + this.direction.y * 30,
                this.direction.x,
                this.direction.y,
                this.effectsContainer
            );
        },
        
        takeDamage: function(amount) {
            // Skip if already dead
            if (!this.alive) return true;
            
            // Apply damage
            this.health -= amount;
            
            // Create damage number
            new game.Effect.FloatingText(
                this.position.x,
                this.position.y - 30,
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
            this.sprite.play('hit');
            game.audio.playSound('sfx-hit');
            
            // Knockback effect
            const knockback = 8;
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
            
            // Remove collision
            game.scene.world.removeBody(this.body);
            this.body = null;
            
            // Play death sound
            game.audio.playSound('sfx-explosion');
            
            // Remove after animation completes
            game.timer.add(1000, this.remove.bind(this));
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
            // Return to previous animation after attack or hit
            if (anim === 'attack' || anim === 'hit') {
                if (this.body && (this.body.velocity.x !== 0 || this.body.velocity.y !== 0)) {
                    this.sprite.play('move');
                } else {
                    this.sprite.play('idle');
                }
            }
        }
    });
    
});