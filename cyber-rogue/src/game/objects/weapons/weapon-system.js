/**
 * Weapon System
 * Manages player weapons and projectiles
 */
game.module(
    'game.objects.weapons.weapon-system'
)
.require(
    'engine.sprite',
    'engine.physics'
)
.body(function() {
    
    game.createClass('WeaponSystem', {
        init: function(player, projectilesContainer) {
            this.player = player;
            this.projectilesContainer = projectilesContainer;
            
            // Initialize weapons collection
            this.weapons = {};
            this.projectiles = [];
            
            // Direction for aiming weapons
            this.aimDirection = {x: 1, y: 0};
            
            // Current active weapon
            this.currentWeapon = null;
        },
        
        createWeapon: function(type, properties) {
            // Create weapon based on type
            const weapon = {
                type: type,
                level: 1,
                damage: properties.damage || 10,
                cooldown: properties.cooldown || 500,
                range: properties.range || 100,
                projectileSpeed: properties.projectileSpeed || 500,
                lastFireTime: 0,
                properties: properties
            };
            
            // Add to weapons collection
            this.weapons[type] = weapon;
            
            return weapon;
        },
        
        switchWeapon: function(type) {
            // Ensure weapon exists
            if (!this.weapons[type]) {
                console.error('Weapon type does not exist:', type);
                return;
            }
            
            // Set current weapon
            this.currentWeapon = this.weapons[type];
            
            // Play sound
            game.audio.playSound('sfx-melee');
        },
        
        upgradeWeapon: function(type) {
            // Ensure weapon exists
            if (!this.weapons[type]) {
                console.error('Weapon type does not exist:', type);
                return;
            }
            
            const weapon = this.weapons[type];
            
            // Increase weapon level
            weapon.level++;
            
            // Improve weapon properties based on level
            weapon.damage = Math.round(weapon.properties.damage * (1 + (weapon.level - 1) * 0.25));
            weapon.cooldown = Math.round(weapon.properties.cooldown * (1 - (weapon.level - 1) * 0.1));
            
            // For ranged weapons, improve projectile properties
            if (type === 'ranged') {
                weapon.projectileSpeed = Math.round(weapon.properties.projectileSpeed * (1 + (weapon.level - 1) * 0.15));
                
                // Add multiple projectiles at higher levels
                if (weapon.level >= 3) {
                    weapon.projectileCount = 3;
                    weapon.spreadAngle = 15; // degrees
                }
            }
            
            // For melee weapons, improve area of effect
            if (type === 'melee') {
                weapon.range = Math.round(weapon.properties.range * (1 + (weapon.level - 1) * 0.2));
                
                // Add area effect at higher levels
                if (weapon.level >= 3) {
                    weapon.areaEffect = true;
                }
            }
            
            // Create upgrade effect
            new game.Effect.Upgrade(
                this.player.sprite.position.x,
                this.player.sprite.position.y,
                game.scene.effectsContainer
            );
            
            // Play upgrade sound
            game.audio.playSound('sfx-powerup');
            
            return weapon;
        },
        
        update: function() {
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
        
        aim: function(dirX, dirY) {
            // Store aim direction
            this.aimDirection.x = dirX;
            this.aimDirection.y = dirY;
        },
        
        attack: function(weaponType) {
            // Get weapon
            const weapon = this.weapons[weaponType];
            
            if (!weapon) {
                console.error('Weapon type does not exist:', weaponType);
                return;
            }
            
            // Check cooldown
            const currentTime = game.system.now;
            if (currentTime - weapon.lastFireTime < weapon.cooldown) {
                return;
            }
            
            // Set last fire time
            weapon.lastFireTime = currentTime;
            
            // Handle different weapon types
            if (weaponType === 'melee') {
                this.meleeAttack(weapon);
            } else if (weaponType === 'ranged') {
                this.rangedAttack(weapon);
            }
        },
        
        meleeAttack: function(weapon) {
            // Create melee hitbox in front of player
            const playerPos = this.player.sprite.position;
            const hitboxX = playerPos.x + this.aimDirection.x * weapon.range/2;
            const hitboxY = playerPos.y + this.aimDirection.y * weapon.range/2;
            
            // Create melee effect
            new game.Effect.MeleeSwing(
                hitboxX,
                hitboxY,
                this.aimDirection.x,
                this.aimDirection.y,
                weapon.range,
                weapon.level,
                game.scene.effectsContainer
            );
            
            // Check for enemies in range
            const enemies = game.scene.enemyManager.enemies;
            const hitEnemies = [];
            
            for (let i = 0; i < enemies.length; i++) {
                const enemy = enemies[i];
                
                // Skip inactive enemies
                if (!enemy.active) continue;
                
                // Calculate distance to enemy
                const dx = enemy.position.x - playerPos.x;
                const dy = enemy.position.y - playerPos.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                // Check if enemy is in range
                if (distance <= weapon.range) {
                    // Check if enemy is in the attack arc (120 degrees in front)
                    const dot = this.aimDirection.x * dx + this.aimDirection.y * dy;
                    if (dot > 0 || weapon.level >= 3) { // Level 3+ hits all around
                        hitEnemies.push(enemy);
                    }
                }
            }
            
            // Apply damage to hit enemies
            hitEnemies.forEach(enemy => {
                // Calculate damage with combo multiplier
                const baseDamage = weapon.damage;
                const comboMultiplier = game.scene.comboSystem.getMultiplier();
                const totalDamage = Math.round(baseDamage * comboMultiplier);
                
                // Apply damage
                const killed = enemy.takeDamage(totalDamage);
                
                // Create hit effect
                new game.Effect.Hit(
                    enemy.position.x,
                    enemy.position.y,
                    game.scene.effectsContainer
                );
                
                // If enemy killed
                if (killed) {
                    // Add score based on enemy type and combo
                    game.scene.addScore(enemy.score * comboMultiplier);
                    
                    // Increment combo
                    game.scene.comboSystem.incrementCombo();
                    
                    // Create explosion effect
                    new game.Effect.Explosion(
                        enemy.position.x,
                        enemy.position.y,
                        game.scene.effectsContainer
                    );
                    
                    // Chance to spawn pickup
                    game.scene.trySpawnPickup(enemy.position.x, enemy.position.y);
                }
            });
            
            // Play sound effect
            game.audio.playSound('sfx-melee');
        },
        
        rangedAttack: function(weapon) {
            // Determine number of projectiles to fire
            const projectileCount = weapon.projectileCount || 1;
            const spreadAngle = weapon.spreadAngle || 0;
            
            // Calculate base angle from aim direction
            const baseAngle = Math.atan2(this.aimDirection.y, this.aimDirection.x);
            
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
                this.createProjectile(
                    this.player.sprite.position.x + dirX * 30, // Offset from player center
                    this.player.sprite.position.y + dirY * 30,
                    dirX,
                    dirY,
                    weapon.projectileSpeed,
                    weapon.damage,
                    weapon.range,
                    weapon.level
                );
            }
            
            // Play sound effect
            game.audio.playSound('sfx-shoot');
        },
        
        createProjectile: function(x, y, dirX, dirY, speed, damage, range, level) {
            // Create projectile sprite
            const projectile = new game.Sprite('bullets', 'bullet-' + level + '.png');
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
            projectile.level = level;
            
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
                collisionGroup: game.scene.collisionGroups.playerProjectile,
                collideAgainst: [
                    game.scene.collisionGroups.enemy,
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
            
            // Add trail effect based on level
            if (level >= 2) {
                this.addProjectileTrail(projectile);
            }
            
            return projectile;
        },
        
        addProjectileTrail: function(projectile) {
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
            
            // Color based on projectile level
            let color;
            switch(projectile.level) {
                case 2: color = 0x00ffff; break;
                case 3: color = 0xff00ff; break;
                case 4: color = 0xffff00; break;
                default: color = 0x00ffff;
            }
            
            trail.tint = color;
            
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