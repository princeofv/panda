/**
 * Effects Manager
 * Coordinates all visual effects systems
 */
game.module(
    'game.objects.effects.effects-manager'
)
.require(
    'game.objects.effects.effects',
    'game.objects.effects.particle-system',
    'game.objects.effects.svg-effects'
)
.body(function() {
    
    /**
     * Effects Manager
     * Centralized system to manage and coordinate all visual effects
     */
    game.EffectsManager = game.Class.extend({
        /**
         * Initialize the effects manager
         * @param {game.Scene} scene - The current scene
         */
        init: function(scene) {
            this.scene = scene;
            
            // Create containers
            this.backgroundEffectsContainer = new game.Container();
            this.midgroundEffectsContainer = new game.Container();
            this.foregroundEffectsContainer = new game.Container();
            
            // Add containers to scene
            if (this.scene.backgroundContainer) {
                this.scene.backgroundContainer.addChild(this.backgroundEffectsContainer);
            } else {
                this.scene.stage.addChild(this.backgroundEffectsContainer);
            }
            
            if (this.scene.container) {
                this.scene.container.addChild(this.midgroundEffectsContainer);
            } else {
                this.scene.stage.addChild(this.midgroundEffectsContainer);
            }
            
            if (this.scene.uiContainer) {
                this.scene.uiContainer.addChild(this.foregroundEffectsContainer);
            } else {
                this.scene.stage.addChild(this.foregroundEffectsContainer);
            }
            
            // Initialize SVG effects
            this.svgEffects = new game.SVGNeonRenderer();
            
            // Create neon grid effect for background
            this.createBackgroundGrid();
            
            // Active effects tracking
            this.activeEffects = {
                particles: [],
                neon: [],
                sprites: []
            };
            
            // Create effect pools (for performance)
            this.effectPools = {};
        },
        
        /**
         * Create background grid effect
         */
        createBackgroundGrid: function() {
            // Create a cyberpunk grid background
            this.backgroundGrid = this.svgEffects.createNeonGrid({
                width: game.width * 2,
                height: game.height * 2,
                cellSize: 80,
                color: '#00ffff',
                thickness: 1
            });
            
            // Add perspective transform
            this.backgroundGrid.setAttribute('transform', 'rotate(-5) skewX(45) scale(1, 0.3) translate(0, 300)');
        },
        
        /**
         * Create floating text effect
         * @param {Number} x - X position
         * @param {Number} y - Y position
         * @param {String|Number} text - Text to display
         * @param {String} color - Text color
         * @param {game.Container} container - Container to add the text to (optional)
         * @returns {Object} The created text object
         */
        createFloatingText: function(x, y, text, color, container) {
            container = container || this.foregroundEffectsContainer;
            return game.Effect.FloatingText(x, y, text, container, color);
        },
        
        /**
         * Create hit effect
         * @param {Number} x - X position
         * @param {Number} y - Y position
         * @param {String} color - Effect color
         * @returns {Object} The created effect
         */
        createHitEffect: function(x, y, color) {
            // Create particle effect
            game.ParticleEffects.neonSparks(
                x, y, 
                Math.random() * Math.PI * 2, 
                color || '#ffff00', 
                this.midgroundEffectsContainer
            );
            
            // Create sprite effect
            return game.Effect.Hit(x, y, this.midgroundEffectsContainer);
        },
        
        /**
         * Create explosion effect
         * @param {Number} x - X position
         * @param {Number} y - Y position
         * @param {String} color - Effect color
         * @returns {Object} The created effect
         */
        createExplosionEffect: function(x, y, color) {
            // Create SVG shockwave
            const shockwave = this.svgEffects.createNeonCircle({
                x: x,
                y: y,
                radius: 5,
                color: color || '#ff00ff',
                width: 3,
                fill: false
            });
            
            // Animate shockwave
            let radius = 5;
            const shockwaveInterval = setInterval(() => {
                radius += 10;
                shockwave.setAttribute('r', radius);
                shockwave.setAttribute('opacity', (1 - radius / 150).toFixed(2));
                
                if (radius >= 150) {
                    clearInterval(shockwaveInterval);
                    this.svgEffects.removeEffect(shockwave);
                }
            }, 30);
            
            // Create particle explosion
            game.ParticleEffects.neonExplosion(
                x, y, 
                color || '#ff00ff', 
                this.midgroundEffectsContainer
            );
            
            // Create sprite effect
            return game.Effect.Explosion(x, y, this.midgroundEffectsContainer);
        },
        
        /**
         * Create muzzle flash effect
         * @param {Number} x - X position
         * @param {Number} y - Y position
         * @param {Number} dirX - X direction
         * @param {Number} dirY - Y direction
         * @returns {Object} The created effect
         */
        createMuzzleFlash: function(x, y, dirX, dirY) {
            // Create particle effect
            game.ParticleEffects.neonSparks(
                x, y, 
                Math.atan2(dirY, dirX),
                '#ffff00', 
                this.midgroundEffectsContainer
            );
            
            // Create sprite effect
            return game.Effect.MuzzleFlash(x, y, dirX, dirY, this.midgroundEffectsContainer);
        },
        
        /**
         * Create melee swing effect
         * @param {Number} x - X position
         * @param {Number} y - Y position
         * @param {Number} dirX - X direction
         * @param {Number} dirY - Y direction
         * @param {Number} range - Swing range
         * @param {Number} level - Weapon level
         * @returns {Object} The created effect
         */
        createMeleeSwingEffect: function(x, y, dirX, dirY, range, level) {
            // Create SVG arc
            const angle = Math.atan2(dirY, dirX);
            const pathData = this.createArcPath(x, y, range, angle - 0.7, angle + 0.7);
            
            // Choose color based on level
            let color;
            switch(level) {
                case 1: color = '#ffffff'; break;
                case 2: color = '#00ffff'; break;
                case 3: color = '#ff00ff'; break;
                default: color = '#ffff00';
            }
            
            const arc = this.svgEffects.createNeonPath({
                d: pathData,
                color: color,
                width: 3 + level,
                fill: false
            });
            
            // Animate arc
            let opacity = 1;
            const arcInterval = setInterval(() => {
                opacity -= 0.1;
                arc.setAttribute('opacity', opacity.toFixed(2));
                
                if (opacity <= 0) {
                    clearInterval(arcInterval);
                    this.svgEffects.removeEffect(arc);
                }
            }, 50);
            
            // Create sprite effect
            return game.Effect.MeleeSwing(x, y, dirX, dirY, range, level, this.midgroundEffectsContainer);
        },
        
        /**
         * Helper function to create an arc path
         * @param {Number} x - Center X
         * @param {Number} y - Center Y
         * @param {Number} radius - Arc radius
         * @param {Number} startAngle - Start angle in radians
         * @param {Number} endAngle - End angle in radians
         * @returns {String} SVG path data
         */
        createArcPath: function(x, y, radius, startAngle, endAngle) {
            const startX = x + Math.cos(startAngle) * radius;
            const startY = y + Math.sin(startAngle) * radius;
            const endX = x + Math.cos(endAngle) * radius;
            const endY = y + Math.sin(endAngle) * radius;
            
            // Arc flag is 1 if angle is greater than 180 degrees
            const largeArcFlag = (endAngle - startAngle) > Math.PI ? 1 : 0;
            
            return `M ${startX} ${startY} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${endX} ${endY}`;
        },
        
        /**
         * Create dash effect
         * @param {Number} x - X position
         * @param {Number} y - Y position
         * @param {Number} dirX - X direction
         * @param {Number} dirY - Y direction
         * @returns {Object} The created effect
         */
        createDashEffect: function(x, y, dirX, dirY) {
            // Create trail effect
            return game.Effect.Dash(x, y, dirX, dirY, this.midgroundEffectsContainer);
        },
        
        /**
         * Create trail effect that follows an object
         * @param {Object} target - Object to follow (must have position property)
         * @param {String} color - Trail color
         * @returns {Object} The created effect
         */
        createTrailEffect: function(target, color) {
            return game.ParticleEffects.neonTrail(
                target.position.x, 
                target.position.y, 
                color || '#00ffff', 
                this.backgroundEffectsContainer
            );
        },
        
        /**
         * Create energy field/shield effect
         * @param {Number} x - X position
         * @param {Number} y - Y position
         * @param {Number} radius - Shield radius
         * @param {String} color - Shield color
         * @returns {Object} The created effect object
         */
        createShieldEffect: function(x, y, radius, color) {
            // Create SVG circle
            const shield = this.svgEffects.createNeonCircle({
                x: x,
                y: y,
                radius: radius,
                color: color || '#00ffff',
                width: 3,
                fill: false
            });
            
            // Create particle effect
            const particles = game.ParticleEffects.energyField(
                x, y, radius, 
                color || '#00ffff', 
                this.midgroundEffectsContainer
            );
            
            // Return composite object
            return {
                shield: shield,
                particles: particles,
                position: { x: x, y: y },
                
                // Update position
                update: function(newX, newY) {
                    this.position.x = newX;
                    this.position.y = newY;
                    shield.setAttribute('cx', newX);
                    shield.setAttribute('cy', newY);
                    particles.position.x = newX;
                    particles.position.y = newY;
                },
                
                // Destroy effect
                destroy: function() {
                    this.svgEffects.removeEffect(shield);
                    this.midgroundEffectsContainer.removeChild(particles);
                }.bind(this)
            };
        },
        
        /**
         * Create teleport effect
         * @param {Number} x - X position
         * @param {Number} y - Y position
         * @param {String} color - Effect color
         */
        createTeleportEffect: function(x, y, color) {
            // Create SVG circle that expands and fades
            const teleport = this.svgEffects.createNeonCircle({
                x: x,
                y: y,
                radius: 5,
                color: color || '#ff00ff',
                width: 2,
                fill: true,
                fillOpacity: 0.5
            });
            
            // Animate teleport
            let radius = 5;
            const teleportInterval = setInterval(() => {
                radius += 5;
                teleport.setAttribute('r', radius);
                teleport.setAttribute('opacity', (1 - radius / 100).toFixed(2));
                
                if (radius >= 100) {
                    clearInterval(teleportInterval);
                    this.svgEffects.removeEffect(teleport);
                }
            }, 30);
            
            // Create particle effect
            return game.ParticleEffects.teleportEffect(
                x, y, 
                color || '#ff00ff', 
                this.midgroundEffectsContainer
            );
        },
        
        /**
         * Create boss entrance effect
         * @param {Number} x - X position
         * @param {Number} y - Y position
         */
        createBossEntranceEffect: function(x, y) {
            // Create multiple SVG circles expanding outward
            for (let i = 0; i < 3; i++) {
                setTimeout(() => {
                    const circle = this.svgEffects.createNeonCircle({
                        x: x,
                        y: y,
                        radius: 10,
                        color: '#ff0000',
                        width: 5 - i,
                        fill: false
                    });
                    
                    let radius = 10;
                    const interval = setInterval(() => {
                        radius += 15;
                        circle.setAttribute('r', radius);
                        circle.setAttribute('opacity', (1 - radius / 300).toFixed(2));
                        
                        if (radius >= 300) {
                            clearInterval(interval);
                            this.svgEffects.removeEffect(circle);
                        }
                    }, 30);
                }, i * 300);
            }
            
            // Create neon text "warning" that flashes
            const warningText = this.svgEffects.createNeonText({
                x: game.width / 2,
                y: game.height / 2,
                text: "BOSS INCOMING",
                color: '#ff0000',
                font: 'bold 48px Arial'
            });
            
            // Center text
            warningText.setAttribute('text-anchor', 'middle');
            
            // Animate warning text
            let visible = true;
            const textInterval = setInterval(() => {
                visible = !visible;
                warningText.setAttribute('opacity', visible ? '1' : '0');
            }, 300);
            
            // Remove text after a few seconds
            setTimeout(() => {
                clearInterval(textInterval);
                this.svgEffects.removeEffect(warningText);
            }, 3000);
            
            // Create standard boss entrance effect
            return game.Effect.BossEntrance(x, y, this.midgroundEffectsContainer);
        },
        
        /**
         * Create powerup glow effect
         * @param {Object} target - Object to follow
         * @param {String} color - Glow color
         * @returns {Object} The created effect
         */
        createPowerupGlow: function(target, color) {
            return game.ParticleEffects.powerupGlow(
                target, 
                color || '#ffff00', 
                this.midgroundEffectsContainer
            );
        },
        
        /**
         * Create health regeneration effect
         * @param {Object} target - Object to follow
         * @returns {Object} The created effect
         */
        createHealthRegenEffect: function(target) {
            return game.ParticleEffects.healthRegen(
                target, 
                this.foregroundEffectsContainer
            );
        },
        
        /**
         * Create boss aura effect
         * @param {Object} target - Boss object to follow
         * @returns {Object} The created effect
         */
        createBossAura: function(target) {
            return game.ParticleEffects.bossAura(
                target, 
                this.midgroundEffectsContainer
            );
        },
        
        /**
         * Create combo effect
         * @param {Number} x - X position
         * @param {Number} y - Y position
         * @param {Number} combo - Combo count
         * @returns {Object} The created effect
         */
        createComboEffect: function(x, y, combo) {
            // Create floating text with combo count
            const comboText = this.createFloatingText(
                x, y, 
                `${combo}x COMBO!`, 
                combo > 10 ? '#ff00ff' : (combo > 5 ? '#ffff00' : '#ffffff')
            );
            
            // Scale based on combo count
            const scale = 1 + (Math.min(combo, 20) / 10);
            comboText.scale.set(scale, scale);
            
            // Add SVG glow if high combo
            if (combo >= 5) {
                const glowText = this.svgEffects.createNeonText({
                    x: x,
                    y: y,
                    text: `${combo}x COMBO!`,
                    color: combo > 10 ? '#ff00ff' : '#ffff00',
                    font: `bold ${24 * scale}px Arial`
                });
                
                // Center text
                glowText.setAttribute('text-anchor', 'middle');
                
                // Animate text
                let posY = y;
                const textInterval = setInterval(() => {
                    posY -= 1;
                    glowText.setAttribute('y', posY);
                    glowText.setAttribute('opacity', (1 - (y - posY) / 50).toFixed(2));
                    
                    if (posY <= y - 50) {
                        clearInterval(textInterval);
                        this.svgEffects.removeEffect(glowText);
                    }
                }, 30);
            }
            
            return comboText;
        },
        
        /**
         * Create upgrade effect
         * @param {Number} x - X position
         * @param {Number} y - Y position
         * @returns {Object} The created effect
         */
        createUpgradeEffect: function(x, y) {
            // Create SVG effect - expanding hexagon
            const hexagon = this.createHexagonPath(x, y, 10);
            const path = this.svgEffects.createNeonPath({
                d: hexagon,
                color: '#00ffff',
                width: 2,
                fill: false
            });
            
            // Animate hexagon
            let size = 10;
            const maxSize = 100;
            const hexInterval = setInterval(() => {
                size += 5;
                const newHexagon = this.createHexagonPath(x, y, size);
                path.setAttribute('d', newHexagon);
                path.setAttribute('opacity', (1 - size / maxSize).toFixed(2));
                
                if (size >= maxSize) {
                    clearInterval(hexInterval);
                    this.svgEffects.removeEffect(path);
                }
            }, 30);
            
            // Create sprite effect
            return game.Effect.Upgrade(x, y, this.midgroundEffectsContainer);
        },
        
        /**
         * Helper function to create hexagon path
         * @param {Number} x - Center X
         * @param {Number} y - Center Y
         * @param {Number} radius - Hexagon radius
         * @returns {String} SVG path data
         */
        createHexagonPath: function(x, y, radius) {
            const points = [];
            
            for (let i = 0; i < 6; i++) {
                const angle = (Math.PI / 3) * i;
                const px = x + radius * Math.cos(angle);
                const py = y + radius * Math.sin(angle);
                points.push(`${px},${py}`);
            }
            
            return `M${points[0]} L${points[1]} L${points[2]} L${points[3]} L${points[4]} L${points[5]} Z`;
        },
        
        /**
         * Create neon line effect
         * @param {Number} x1 - Start X
         * @param {Number} y1 - Start Y
         * @param {Number} x2 - End X
         * @param {Number} y2 - End Y
         * @param {String} color - Line color
         * @param {Number} duration - Effect duration in ms (0 for permanent)
         * @returns {Object} The created line object
         */
        createNeonLine: function(x1, y1, x2, y2, color, duration) {
            const line = this.svgEffects.createNeonLine({
                x1: x1,
                y1: y1,
                x2: x2,
                y2: y2,
                color: color || '#00ffff',
                width: 2
            });
            
            if (duration > 0) {
                setTimeout(() => {
                    this.svgEffects.removeEffect(line);
                }, duration);
            }
            
            return line;
        },
        
        /**
         * Clean up effects
         * Remove all active effects
         */
        cleanup: function() {
            // Remove all particles
            this.activeEffects.particles.forEach(particle => {
                if (particle && particle.parent) {
                    particle.parent.removeChild(particle);
                }
            });
            
            // Remove all neon effects
            this.svgEffects.removeAllEffects();
            
            // Recreate background grid
            this.createBackgroundGrid();
            
            // Clear active effects
            this.activeEffects = {
                particles: [],
                neon: [],
                sprites: []
            };
        },
        
        /**
         * Destroy the effects manager
         * Clean up all resources
         */
        destroy: function() {
            // Clean up all effects
            this.cleanup();
            
            // Destroy SVG effects
            this.svgEffects.destroy();
            
            // Remove containers from scene
            if (this.backgroundEffectsContainer.parent) {
                this.backgroundEffectsContainer.parent.removeChild(this.backgroundEffectsContainer);
            }
            
            if (this.midgroundEffectsContainer.parent) {
                this.midgroundEffectsContainer.parent.removeChild(this.midgroundEffectsContainer);
            }
            
            if (this.foregroundEffectsContainer.parent) {
                this.foregroundEffectsContainer.parent.removeChild(this.foregroundEffectsContainer);
            }
        }
    });
    
});