/**
 * Player Object
 * Main player character for Cyber Rogue
 */
game.module(
    'game.objects.player.player'
)
.require(
    'engine.sprite',
    'engine.physics',
    'game.objects.weapons.weapon-system'
)
.body(function() {
    
    game.createClass('Player', {
        // Player properties
        speed: game.CONFIG.PLAYER.SPEED,
        maxHealth: game.CONFIG.PLAYER.MAX_HEALTH,
        maxShield: game.CONFIG.PLAYER.MAX_SHIELD,
        invulnerableTime: 1000, // ms of invulnerability after taking damage
        
        // Animation speeds
        animSpeed: {
            idle: 0.1,
            run: 0.2,
            attack: 0.3,
            dash: 0.4
        },
        
        // Dash properties
        dashCooldown: game.CONFIG.PLAYER.DASH_COOLDOWN,
        dashSpeed: game.CONFIG.PLAYER.SPEED * 3,
        dashDuration: 300, // ms
        
        init: function(x, y) {
            // Create main player sprite
            this.sprite = new game.AnimatedSprite('player');
            this.sprite.anchor.set(0.5, 0.5);
            this.sprite.animationSpeed = this.animSpeed.idle;
            this.sprite.position.set(x, y);
            this.addChild(this.sprite);
            
            // Set up animations
            this.setupAnimations();
            
            // Start with idle animation
            this.sprite.play('idle');
            
            // Initialize properties
            this.health = this.maxHealth;
            this.shield = 0;
            this.direction = {x: 1, y: 0}; // Facing right by default
            this.invulnerable = false;
            this.dashing = false;
            this.canDash = true;
            this.alive = true;
            
            // Set up physics
            this.setupPhysics();
            
            // Initialize weapon system (but don't create weapons yet)
            this.currentWeapon = 'melee';
        },
        
        setupAnimations: function() {
            // Add animation sequences
            this.sprite.addAnimation('idle', [0, 1, 2, 3, 4]);
            this.sprite.addAnimation('run', [5, 6, 7, 8, 9]);
            this.sprite.addAnimation('attack_melee', [10, 11, 12, 13, 14]);
            this.sprite.addAnimation('attack_ranged', [15, 16, 17, 18, 19]);
            this.sprite.addAnimation('dash', [20, 21, 22, 23, 24]);
            this.sprite.addAnimation('hurt', [25, 26, 27]);
            this.sprite.addAnimation('death', [28, 29, 30, 31, 32, 33]);
            
            // Set animation callbacks
            this.sprite.onAnimationComplete = this.onAnimationComplete.bind(this);
        },
        
        setupPhysics: function() {
            // Create physics body
            this.body = new game.Physics.Body({
                position: {
                    x: this.sprite.position.x,
                    y: this.sprite.position.y
                },
                mass: 1,
                collisionGroup: game.scene.collisionGroups.player,
                collideAgainst: [
                    game.scene.collisionGroups.enemy,
                    game.scene.collisionGroups.obstacle,
                    game.scene.collisionGroups.pickup,
                    game.scene.collisionGroups.enemyProjectile
                ]
            });
            
            // Create hitbox (smaller than sprite)
            this.body.addShape(new game.Physics.Circle(20));
            
            // Add body to world
            game.scene.world.addBody(this.body);
            
            // Link body to sprite
            this.body.sprite = this;
        },
        
        initWeapons: function(projectilesContainer) {
            // Initialize weapon system
            this.weapons = new game.WeaponSystem(this, projectilesContainer);
            
            // Create base weapons
            this.weapons.createWeapon('melee', {
                damage: game.CONFIG.PLAYER.MELEE_DAMAGE,
                cooldown: game.CONFIG.WEAPON.MELEE.COOLDOWN,
                range: game.CONFIG.WEAPON.MELEE.RANGE
            });
            
            this.weapons.createWeapon('ranged', {
                damage: game.CONFIG.PLAYER.RANGED_DAMAGE,
                cooldown: game.CONFIG.WEAPON.RANGED.COOLDOWN,
                projectileSpeed: game.CONFIG.WEAPON.RANGED.PROJECTILE_SPEED,
                range: game.CONFIG.WEAPON.RANGED.RANGE
            });
            
            // Start with melee weapon
            this.switchWeapon('melee');
        },
        
        update: function() {
            // Update animation
            this.updateAnimation();
            
            // Update position from physics body
            this.sprite.position.x = this.body.position.x;
            this.sprite.position.y = this.body.position.y;
            
            // Update weapon system
            if (this.weapons) {
                this.weapons.update();
            }
        },
        
        updateAnimation: function() {
            // Skip animation updates if death animation is playing
            if (this.sprite.currentAnimation === 'death' && this.sprite.playing) {
                return;
            }
            
            // Update animation based on state
            if (this.dashing && this.sprite.currentAnimation !== 'dash') {
                this.sprite.play('dash');
            }
        },
        
        move: function(dx, dy) {
            // Skip movement if death animation is playing
            if (!this.alive || this.sprite.currentAnimation === 'death') {
                return;
            }
            
            // Calculate movement
            let moveSpeed = this.dashing ? this.dashSpeed : this.speed;
            
            if (dx !== 0 || dy !== 0) {
                // Set velocity
                this.body.velocity.x = dx * moveSpeed;
                this.body.velocity.y = dy * moveSpeed;
                
                // Update direction (for aiming)
                if (dx !== 0) {
                    this.direction.x = dx > 0 ? 1 : -1;
                    
                    // Flip sprite based on direction
                    this.sprite.scale.x = this.direction.x;
                }
                
                // Play run animation if not attacking or dashing
                if (!this.dashing && 
                    this.sprite.currentAnimation !== 'attack_melee' && 
                    this.sprite.currentAnimation !== 'attack_ranged') {
                    if (this.sprite.currentAnimation !== 'run') {
                        this.sprite.play('run');
                        this.sprite.animationSpeed = this.animSpeed.run;
                    }
                }
            } else {
                // No movement input
                this.body.velocity.x = 0;
                this.body.velocity.y = 0;
                
                // Play idle animation if not attacking or dashing
                if (!this.dashing && 
                    this.sprite.currentAnimation !== 'attack_melee' && 
                    this.sprite.currentAnimation !== 'attack_ranged' &&
                    this.sprite.currentAnimation !== 'hurt') {
                    if (this.sprite.currentAnimation !== 'idle') {
                        this.sprite.play('idle');
                        this.sprite.animationSpeed = this.animSpeed.idle;
                    }
                }
            }
        },
        
        aim: function(x, y) {
            // Calculate direction vector to target position
            const dx = x - this.sprite.position.x;
            const dy = y - this.sprite.position.y;
            
            // Normalize direction
            const length = Math.sqrt(dx * dx + dy * dy);
            if (length > 0) {
                this.direction.x = dx / length;
                this.direction.y = dy / length;
            }
            
            // Update sprite direction
            if (this.direction.x !== 0) {
                this.sprite.scale.x = this.direction.x > 0 ? 1 : -1;
            }
            
            // Update weapon aim direction
            if (this.weapons) {
                this.weapons.aim(this.direction.x, this.direction.y);
            }
        },
        
        attack: function(weaponType) {
            // Skip attack if dead or currently dashing
            if (!this.alive || this.dashing) {
                return;
            }
            
            // Play attack animation
            this.sprite.play('attack_' + weaponType);
            this.sprite.animationSpeed = this.animSpeed.attack;
            
            // Use weapon
            if (this.weapons) {
                this.weapons.attack(weaponType);
                
                // Create attack visual effects based on weapon type
                const pos = this.sprite.position;
                const dir = this.lookDirection;
                
                if (weaponType === 'melee') {
                    // Create melee swing effect
                    if (game.scene.effects) {
                        const weaponLevel = this.weapons.getMeleeLevel();
                        const range = this.weapons.getMeleeRange();
                        
                        game.scene.effects.createMeleeSwingEffect(
                            pos.x, pos.y,
                            dir.x, dir.y,
                            range,
                            weaponLevel
                        );
                    }
                    
                    // Play melee swing sound
                    game.audio.playSound('attack-melee');
                } else if (weaponType === 'ranged') {
                    // Create muzzle flash effect
                    if (game.scene.effects) {
                        game.scene.effects.createMuzzleFlash(
                            pos.x + dir.x * 30, 
                            pos.y + dir.y * 30,
                            dir.x, dir.y
                        );
                    }
                    
                    // Play ranged attack sound
                    game.audio.playSound('attack-ranged');
                }
            }
        },
        
        switchWeapon: function(weaponType) {
            // Skip weapon switch if dead
            if (!this.alive) {
                return;
            }
            
            this.currentWeapon = weaponType;
            
            // Update weapon system
            if (this.weapons) {
                this.weapons.switchWeapon(weaponType);
            }
        },
        
        upgradeWeapon: function(weaponType) {
            // Skip upgrade if dead
            if (!this.alive) {
                return;
            }
            
            // Upgrade weapon in weapon system
            if (this.weapons) {
                this.weapons.upgradeWeapon(weaponType);
            }
        },
        
        dash: function() {
            // Skip dash if dead or already dashing or on cooldown
            if (!this.alive || this.dashing || !this.canDash) {
                return;
            }
            
            // Start dash
            this.dashing = true;
            this.canDash = false;
            
            // Play dash animation
            this.sprite.play('dash');
            this.sprite.animationSpeed = this.animSpeed.dash;
            
            // Brief invulnerability during dash
            this.setInvulnerable(this.dashDuration);
            
            // Create dash effect
            if (game.scene.effectsContainer) {
                new game.Effect.Dash(
                    this.sprite.position.x,
                    this.sprite.position.y,
                    this.direction.x,
                    this.direction.y,
                    game.scene.effectsContainer
                );
            }
            
            // End dash after duration
            game.timer.add(this.dashDuration, this.endDash.bind(this));
            
            // Play dash sound
            game.audio.playSound('sfx-dash');
        },
        
        endDash: function() {
            // End dash state
            this.dashing = false;
            
            // Reset to idle or run animation
            if (this.body && (this.body.velocity.x !== 0 || this.body.velocity.y !== 0)) {
                this.sprite.play('run');
                this.sprite.animationSpeed = this.animSpeed.run;
            } else {
                this.sprite.play('idle');
                this.sprite.animationSpeed = this.animSpeed.idle;
            }
            
            // Start dash cooldown
            game.timer.add(this.dashCooldown, function() {
                this.canDash = true;
            }.bind(this));
        },
        
        useSkill: function(skillNumber) {
            // Skip skills if dead
            if (!this.alive) {
                return;
            }
            
            // Placeholder for skills system
            console.log('Using skill ' + skillNumber);
        },
        
        takeDamage: function(amount) {
            // Skip damage if invulnerable or dead
            if (this.invulnerable || !this.alive) {
                return;
            }
            
            // Apply damage to shield first if available
            if (this.shield > 0) {
                if (this.shield >= amount) {
                    this.shield -= amount;
                    amount = 0;
                } else {
                    amount -= this.shield;
                    this.shield = 0;
                }
            }
            
            // Apply remaining damage to health
            if (amount > 0) {
                this.health -= amount;
                
                // Play hit animation
                this.sprite.play('hurt');
                this.sprite.animationSpeed = this.animSpeed.attack;
                
                // Make invulnerable briefly
                this.setInvulnerable(this.invulnerableTime);
                
                // Create damage number and effects
                if (game.scene.effects) {
                    // Floating damage text
                    game.scene.effects.createFloatingText(
                        this.sprite.position.x,
                        this.sprite.position.y - 40,
                        '-' + amount,
                        '#ff0000'
                    );
                    
                    // Hit effect
                    game.scene.effects.createHitEffect(
                        this.sprite.position.x,
                        this.sprite.position.y,
                        '#ff0000'
                    );
                    
                    // Create impact effect
                    game.scene.effects.createNeonLine(
                        this.sprite.position.x - 20,
                        this.sprite.position.y - 20,
                        this.sprite.position.x + 20,
                        this.sprite.position.y + 20,
                        '#ff0000',
                        300
                    );
                    game.scene.effects.createNeonLine(
                        this.sprite.position.x + 20,
                        this.sprite.position.y - 20,
                        this.sprite.position.x - 20,
                        this.sprite.position.y + 20,
                        '#ff0000',
                        300
                    );
                }
                
                // Play damage sound
                game.audio.playSound('player-hit');
                
                // Screen shake effect
                game.scene.camera.shake(5, 300);
                
                // Play hit sound
                game.audio.playSound('sfx-hit');
                
                // Check for death
                if (this.health <= 0) {
                    this.die();
                }
            }
            
            return this.health <= 0;
        },
        
        setInvulnerable: function(duration) {
            // Set invulnerable state
            this.invulnerable = true;
            
            // Flash effect to indicate invulnerability
            this.invulnerableTween = game.tween(this.sprite)
                .to({ alpha: 0.3 }, 100)
                .to({ alpha: 1.0 }, 100)
                .loop()
                .start();
            
            // End invulnerability after duration
            game.timer.add(duration, function() {
                this.invulnerable = false;
                
                // Stop flashing
                if (this.invulnerableTween) {
                    this.invulnerableTween.stop();
                    this.sprite.alpha = 1.0;
                }
            }.bind(this));
        },
        
        die: function() {
            // Already dead
            if (!this.alive) {
                return;
            }
            
            this.alive = false;
            this.health = 0;
            
            // Stop all movement
            this.body.velocity.x = 0;
            this.body.velocity.y = 0;
            
            // Play death animation
            this.sprite.play('death');
            this.sprite.animationSpeed = this.animSpeed.idle;
            this.sprite.loop = false;
            
            // Play death sound
            game.audio.playSound('sfx-explosion');
        },
        
        onAnimationComplete: function(anim) {
            // Return to idle after attack animations finish
            if (anim === 'attack_melee' || anim === 'attack_ranged' || anim === 'hurt') {
                if (this.body && (this.body.velocity.x !== 0 || this.body.velocity.y !== 0)) {
                    this.sprite.play('run');
                    this.sprite.animationSpeed = this.animSpeed.run;
                } else {
                    this.sprite.play('idle');
                    this.sprite.animationSpeed = this.animSpeed.idle;
                }
            }
        }
    });
    
});