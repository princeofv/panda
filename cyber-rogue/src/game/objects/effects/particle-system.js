/**
 * Particle System
 * Enhanced particle effects for the game with SVG neon-style rendering
 */
game.module(
    'game.objects.effects.particle-system'
)
.require(
    'engine.sprite',
    'engine.particle',
    'game.objects.effects.effects'
)
.body(function() {
    
    /**
     * Neon Particle Emitter
     * Creates SVG-like neon glowing particles for cyberpunk aesthetic
     */
    game.NeonParticleEmitter = game.Emitter.extend({
        /**
         * Initialize the neon particle emitter
         * @param {Object} options - Configuration options
         * @param {Object} options.position - Starting position {x, y}
         * @param {Number} options.life - Particle lifetime in ms
         * @param {Number} options.frequency - Emission frequency in ms (0 for burst)
         * @param {Number} options.speed - Particle speed
         * @param {Number} options.angle - Emission angle in radians
         * @param {Number} options.angleVar - Variation in angle (radians)
         * @param {Array} options.textures - Textures to use for particles
         * @param {String} options.blendMode - Blend mode (default: 'add')
         * @param {Number} options.startScale - Starting scale of particles
         * @param {Number} options.endScale - Ending scale of particles
         * @param {Number} options.startAlpha - Starting alpha of particles
         * @param {Number} options.endAlpha - Ending alpha of particles
         * @param {Number|Array} options.colorStart - Starting color (hex) or [r,g,b]
         * @param {Number|Array} options.colorEnd - Ending color (hex) or [r,g,b]
         * @param {Number} options.startRotation - Starting rotation in radians
         * @param {Number} options.endRotation - Ending rotation in radians
         * @param {Boolean} options.randomScale - Randomize scale within range
         * @param {Boolean} options.randomAlpha - Randomize alpha within range
         */
        init: function(options) {
            // Default options with neon glow effect settings
            const defaults = {
                blendMode: 'add',
                startScale: 1.0,
                endScale: 0.5,
                startAlpha: 1.0,
                endAlpha: 0.0,
                colorStart: 0x00ffff, // Cyan default
                colorEnd: 0x0088ff,   // Blue fade
                randomScale: true,
                randomAlpha: true,
                randomColor: true,
                glow: true,
                glowDistance: 10,
                glowStrength: 2,
                glowColor: 0x00ffff
            };
            
            // Merge with user options
            const settings = Object.assign({}, defaults, options);
            
            // Call parent constructor with settings
            this._super(settings);
            
            // Set additional properties
            this.startScale = settings.startScale;
            this.endScale = settings.endScale;
            this.startAlpha = settings.startAlpha;
            this.endAlpha = settings.endAlpha;
            this.colorStart = settings.colorStart;
            this.colorEnd = settings.colorEnd;
            this.randomColor = settings.randomColor;
            this.startRotation = settings.startRotation || 0;
            this.endRotation = settings.endRotation || 0;
            this.glow = settings.glow;
            this.glowDistance = settings.glowDistance;
            this.glowStrength = settings.glowStrength;
            this.glowColor = settings.glowColor;
            
            // Add glow filter if enabled and WebGL is available
            if (this.glow && game.renderer.isWebGL) {
                const glowFilter = new game.PIXI.filters.GlowFilter(
                    this.glowDistance,
                    this.glowStrength,
                    0,
                    this.glowColor,
                    0.5
                );
                this.filters = [glowFilter];
            }
        },
        
        /**
         * Override to add custom particle initialization
         */
        initParticle: function(particle) {
            // Call parent method
            this._super(particle);
            
            // Store initial values for tweening
            particle._startScale = this.startScale;
            if (this.randomScale) {
                particle._startScale *= Math.random() * 0.5 + 0.5;
            }
            particle._endScale = this.endScale;
            
            particle._startAlpha = this.startAlpha;
            if (this.randomAlpha) {
                particle._startAlpha *= Math.random() * 0.5 + 0.5;
            }
            particle._endAlpha = this.endAlpha;
            
            particle._startRotation = this.startRotation;
            particle._endRotation = this.endRotation;
            
            // Set initial values
            particle.scale.x = particle.scale.y = particle._startScale;
            particle.alpha = particle._startAlpha;
            particle.rotation = particle._startRotation;
            
            // Set color
            if (this.randomColor) {
                const colors = [0x00ffff, 0xff00ff, 0xffff00, 0x00ff00, 0xff8800];
                particle.tint = colors[Math.floor(Math.random() * colors.length)];
            } else if (this.colorStart) {
                particle.tint = this.colorStart;
            }
            
            // Store original color for tweening
            particle._colorStart = particle.tint;
            particle._colorEnd = this.colorEnd || particle._colorStart;
            
            // Add individual glow for high-end effect if WebGL is available
            if (this.glow && game.renderer.isWebGL && Math.random() < 0.3) {
                const glowFilter = new game.PIXI.filters.GlowFilter(
                    this.glowDistance * (0.5 + Math.random() * 0.5),
                    this.glowStrength * (0.5 + Math.random() * 0.5),
                    0,
                    particle.tint,
                    0.5
                );
                particle.filters = [glowFilter];
            }
        },
        
        /**
         * Override to add custom particle update logic
         */
        updateParticle: function(particle) {
            // Call parent method
            this._super(particle);
            
            // Calculate progress (0 to 1)
            const progress = particle.life / particle.lifetime;
            const inverseProgress = 1 - progress;
            
            // Update scale, alpha, and rotation
            particle.scale.x = particle.scale.y = particle._startScale * inverseProgress + particle._endScale * progress;
            particle.alpha = particle._startAlpha * inverseProgress + particle._endAlpha * progress;
            particle.rotation = particle._startRotation * inverseProgress + particle._endRotation * progress;
            
            // Update color (if WebGL)
            if (game.renderer.isWebGL && particle._colorEnd !== particle._colorStart) {
                const startColor = game.PIXI.utils.hex2rgb(particle._colorStart);
                const endColor = game.PIXI.utils.hex2rgb(particle._colorEnd);
                
                const r = Math.floor(startColor[0] * inverseProgress + endColor[0] * progress) * 255;
                const g = Math.floor(startColor[1] * inverseProgress + endColor[1] * progress) * 255;
                const b = Math.floor(startColor[2] * inverseProgress + endColor[2] * progress) * 255;
                
                particle.tint = (r << 16) | (g << 8) | b;
                
                // Update glow filter color if present
                if (particle.filters && particle.filters.length > 0) {
                    particle.filters[0].color = particle.tint;
                }
            }
        }
    });
    
    /**
     * Collection of particle effect presets
     */
    game.ParticleEffects = {
        // Neon trail effect (player movement, dash)
        neonTrail: function(x, y, color, container) {
            const emitter = new game.NeonParticleEmitter({
                textures: ['effects', 'particle.png'],
                position: { x: x, y: y },
                life: 500,
                frequency: 100,
                speed: 10,
                angle: Math.PI, // Behind player
                angleVar: 0.5,
                startScale: 0.5,
                endScale: 0.1,
                colorStart: color || 0x00ffff,
                amount: 1,
                glow: true,
                glowDistance: 5,
                glowStrength: 1.5
            });
            
            container.addChild(emitter);
            emitter.emit = true;
            
            return emitter;
        },
        
        // Explosion with neon particles
        neonExplosion: function(x, y, color, container) {
            const emitter = new game.NeonParticleEmitter({
                textures: ['effects', 'particle.png'],
                position: { x: x, y: y },
                life: 800,
                frequency: 0, // Burst
                speed: 200,
                angle: 0,
                angleVar: Math.PI * 2, // All directions
                startScale: 1.0,
                endScale: 0.2,
                colorStart: color || 0xff00ff,
                amount: 30,
                glow: true,
                glowDistance: 10,
                glowStrength: 2
            });
            
            container.addChild(emitter);
            emitter.emit = true;
            
            // Auto-remove
            game.timer.add(1500, function() {
                container.removeChild(emitter);
            });
            
            return emitter;
        },
        
        // Sparks effect (for impacts)
        neonSparks: function(x, y, angle, color, container) {
            const emitter = new game.NeonParticleEmitter({
                textures: ['effects', 'spark.png'],
                position: { x: x, y: y },
                life: 400,
                frequency: 0, // Burst
                speed: 300,
                angle: angle || 0,
                angleVar: Math.PI * 0.5, // 90 degrees spread
                startScale: 0.8,
                endScale: 0.2,
                startAlpha: 1.0,
                endAlpha: 0.0,
                colorStart: color || 0xffff00,
                amount: 15,
                glow: true,
                glowDistance: 5,
                glowStrength: 1.5,
                startRotation: 0,
                endRotation: Math.PI * 4 // Spin particles
            });
            
            container.addChild(emitter);
            emitter.emit = true;
            
            // Auto-remove
            game.timer.add(800, function() {
                container.removeChild(emitter);
            });
            
            return emitter;
        },
        
        // Energy field (for shields)
        energyField: function(x, y, radius, color, container) {
            const emitter = new game.NeonParticleEmitter({
                textures: ['effects', 'dot.png'],
                position: { x: x, y: y },
                life: 1000,
                frequency: 50,
                speed: 50,
                angle: 0,
                angleVar: Math.PI * 2, // All directions
                startScale: 0.5,
                endScale: 0.1,
                colorStart: color || 0x00ffff,
                amount: 2,
                glow: true,
                glowDistance: 8,
                glowStrength: 1.8
            });
            
            // Custom update to make particles move in circular pattern
            const originalUpdate = emitter.updateParticle;
            emitter.updateParticle = function(particle) {
                originalUpdate.call(emitter, particle);
                
                // Make particles orbit around center
                const progress = particle.life / particle.lifetime;
                const orbitSpeed = (1 - progress) * 0.1;
                
                // Get current angle and distance from center
                const dx = particle.position.x - x;
                const dy = particle.position.y - y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const angle = Math.atan2(dy, dx);
                
                // Update angle (orbit) and keep distance consistent
                const newAngle = angle + orbitSpeed;
                particle.position.x = x + Math.cos(newAngle) * dist;
                particle.position.y = y + Math.sin(newAngle) * dist;
                
                // Pull slightly toward center/edge to maintain shield shape
                const targetDist = radius * (0.8 + Math.sin(progress * Math.PI * 4) * 0.2);
                const pullFactor = 0.03;
                const newDist = dist * (1 - pullFactor) + targetDist * pullFactor;
                
                particle.position.x = x + Math.cos(newAngle) * newDist;
                particle.position.y = y + Math.sin(newAngle) * newDist;
            };
            
            container.addChild(emitter);
            emitter.emit = true;
            
            return emitter;
        },
        
        // Power-up glow
        powerupGlow: function(target, color, container) {
            const emitter = new game.NeonParticleEmitter({
                textures: ['effects', 'glow.png'],
                position: { x: target.position.x, y: target.position.y },
                life: 1500,
                frequency: 200,
                speed: 20,
                angle: 0,
                angleVar: Math.PI * 2,
                startScale: 1.2,
                endScale: 0.3,
                colorStart: color || 0xffff00,
                amount: 1,
                glow: true,
                glowDistance: 15,
                glowStrength: 1.5
            });
            
            container.addChild(emitter);
            emitter.emit = true;
            
            // Update position to follow target
            emitter.update = function() {
                game.Emitter.prototype.update.call(this);
                if (target && target.position) {
                    this.position.x = target.position.x;
                    this.position.y = target.position.y;
                }
            };
            
            return emitter;
        },
        
        // Teleport effect
        teleportEffect: function(x, y, color, container) {
            // First stage - disappear
            const emitter1 = new game.NeonParticleEmitter({
                textures: ['effects', 'pixel.png'],
                position: { x: x, y: y },
                life: 500,
                frequency: 5,
                speed: 100,
                angle: 0,
                angleVar: Math.PI * 2,
                startScale: 0.2,
                endScale: 1.0,
                colorStart: color || 0xff00ff,
                amount: 5,
                glow: true,
                glowDistance: 10,
                glowStrength: 2
            });
            
            container.addChild(emitter1);
            emitter1.emit = true;
            
            // Second stage - appear (after delay)
            game.timer.add(500, function() {
                emitter1.emit = false;
                
                const emitter2 = new game.NeonParticleEmitter({
                    textures: ['effects', 'dot.png'],
                    position: { x: x, y: y },
                    life: 500,
                    frequency: 0,
                    speed: 200,
                    angle: 0,
                    angleVar: Math.PI * 2,
                    startScale: 1.0,
                    endScale: 0.1,
                    colorStart: color || 0xff00ff,
                    amount: 30,
                    glow: true,
                    glowDistance: 10,
                    glowStrength: 2
                });
                
                container.addChild(emitter2);
                emitter2.emit = true;
                
                // Remove both emitters after effect is complete
                game.timer.add(1000, function() {
                    container.removeChild(emitter1);
                    container.removeChild(emitter2);
                });
            });
            
            return emitter1;
        },
        
        // Health regeneration
        healthRegen: function(target, container) {
            const emitter = new game.NeonParticleEmitter({
                textures: ['effects', 'plus.png'],
                position: { x: target.position.x, y: target.position.y },
                life: 1000,
                frequency: 300,
                speed: 30,
                angle: -Math.PI/2, // Up
                angleVar: 0.3,
                startScale: 0.6,
                endScale: 0.1,
                colorStart: 0x00ff00,
                amount: 1,
                glow: true,
                glowDistance: 8,
                glowStrength: 1.5
            });
            
            container.addChild(emitter);
            emitter.emit = true;
            
            // Update position to follow target
            emitter.update = function() {
                game.Emitter.prototype.update.call(this);
                if (target && target.position) {
                    this.position.x = target.position.x;
                    this.position.y = target.position.y;
                }
            };
            
            return emitter;
        },
        
        // Boss aura
        bossAura: function(target, container) {
            const emitter = new game.NeonParticleEmitter({
                textures: ['effects', 'smoke.png'],
                position: { x: target.position.x, y: target.position.y },
                life: 2000,
                frequency: 100,
                speed: 10,
                angle: 0,
                angleVar: Math.PI * 2,
                startScale: 1.5,
                endScale: 0.5,
                startAlpha: 0.7,
                endAlpha: 0,
                colorStart: 0xff0000,
                colorEnd: 0x880000,
                amount: 1,
                glow: true,
                glowDistance: 15,
                glowStrength: 1.2
            });
            
            container.addChild(emitter);
            emitter.emit = true;
            
            // Update position to follow target
            emitter.update = function() {
                game.Emitter.prototype.update.call(this);
                if (target && target.position) {
                    this.position.x = target.position.x;
                    this.position.y = target.position.y;
                }
            };
            
            return emitter;
        }
    };
    
});