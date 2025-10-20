/**
 * Game Effects
 * Visual effects for the game
 */
game.module(
    'game.objects.effects.effects'
)
.require(
    'engine.sprite',
    'engine.particle'
)
.body(function() {
    
    /**
     * Collection of visual effects
     */
    game.Effect = {
        // Floating text effect (damage numbers, scores)
        FloatingText: function(x, y, text, container, color) {
            const textSprite = new game.Text(text, {
                font: 'bold 24px Arial',
                fill: color || '#ffffff',
                stroke: '#000000',
                strokeThickness: 4,
                align: 'center'
            });
            textSprite.anchor.set(0.5, 0.5);
            textSprite.position.set(x, y);
            
            // Add to container
            container.addChild(textSprite);
            
            // Animate
            game.tween(textSprite)
                .to({ y: y - 50, alpha: 0 }, 1000)
                .onComplete(() => {
                    container.removeChild(textSprite);
                })
                .start();
                
            return textSprite;
        },
        
        // Hit effect (when projectile hits something)
        Hit: function(x, y, container) {
            // Create hit sprite
            const hit = new game.AnimatedSprite('effects', ['hit1.png', 'hit2.png', 'hit3.png', 'hit4.png', 'hit5.png']);
            hit.anchor.set(0.5, 0.5);
            hit.position.set(x, y);
            hit.animationSpeed = 0.3;
            hit.loop = false;
            hit.play();
            
            // Add to container
            container.addChild(hit);
            
            // Remove when animation completes
            hit.onComplete = function() {
                container.removeChild(hit);
            };
            
            return hit;
        },
        
        // Explosion effect
        Explosion: function(x, y, container) {
            // Create explosion sprite
            const explosion = new game.AnimatedSprite('effects', ['explosion1.png', 'explosion2.png', 'explosion3.png', 'explosion4.png', 'explosion5.png', 'explosion6.png']);
            explosion.anchor.set(0.5, 0.5);
            explosion.position.set(x, y);
            explosion.animationSpeed = 0.2;
            explosion.loop = false;
            explosion.play();
            
            // Add to container
            container.addChild(explosion);
            
            // Add particle emitter for additional effect
            const particles = new game.Emitter({
                textures: ['effects', 'particle.png'],
                position: { x: x, y: y },
                life: 500,
                frequency: 0,
                speed: 100,
                scale: 0.5,
                alpha: 0.8,
                rotation: 0,
                blendMode: 'add',
                amount: 20
            });
            particles.tint = 0xff9900;
            
            // Add particles to container
            container.addChild(particles);
            particles.emit = true;
            
            // Remove when animation completes
            explosion.onComplete = function() {
                container.removeChild(explosion);
                container.removeChild(particles);
            };
            
            // Create screen shake if near player
            const playerPos = game.scene.player.sprite.position;
            const dx = x - playerPos.x;
            const dy = y - playerPos.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < 300) {
                const intensity = 10 * (1 - distance / 300);
                game.scene.camera.shake(intensity, 300);
            }
            
            return explosion;
        },
        
        // Muzzle flash effect for ranged attacks
        MuzzleFlash: function(x, y, dirX, dirY, container) {
            // Create muzzle flash sprite
            const muzzle = new game.AnimatedSprite('effects', ['muzzle1.png', 'muzzle2.png', 'muzzle3.png']);
            muzzle.anchor.set(0.5, 0.5);
            muzzle.position.set(x, y);
            muzzle.rotation = Math.atan2(dirY, dirX);
            muzzle.animationSpeed = 0.4;
            muzzle.loop = false;
            muzzle.play();
            
            // Add to container
            container.addChild(muzzle);
            
            // Remove when animation completes
            muzzle.onComplete = function() {
                container.removeChild(muzzle);
            };
            
            return muzzle;
        },
        
        // Melee swing effect
        MeleeSwing: function(x, y, dirX, dirY, range, level, container) {
            // Create swing sprite
            const swing = new game.AnimatedSprite('effects', ['swing1.png', 'swing2.png', 'swing3.png', 'swing4.png', 'swing5.png']);
            swing.anchor.set(0, 0.5);
            swing.position.set(x, y);
            swing.rotation = Math.atan2(dirY, dirX);
            swing.animationSpeed = 0.3;
            swing.loop = false;
            swing.play();
            
            // Scale based on range and level
            const baseScale = range / 100;
            swing.scale.set(baseScale, baseScale * (0.8 + level * 0.1));
            
            // Add tint based on level
            let tint;
            switch(level) {
                case 1: tint = 0xffffff; break;
                case 2: tint = 0x00ffff; break;
                case 3: tint = 0xff00ff; break;
                default: tint = 0xffff00;
            }
            swing.tint = tint;
            
            // Add to container
            container.addChild(swing);
            
            // Remove when animation completes
            swing.onComplete = function() {
                container.removeChild(swing);
            };
            
            return swing;
        },
        
        // Dash effect
        Dash: function(x, y, dirX, dirY, container) {
            // Create trail effect
            const trail = new game.Emitter({
                textures: ['effects', 'dash.png'],
                position: { x: x, y: y },
                life: 300,
                frequency: 10,
                speed: 10,
                scale: 0.8,
                alpha: 0.5,
                rotation: Math.atan2(dirY, dirX),
                blendMode: 'add'
            });
            trail.tint = 0x00ffff;
            
            // Add to container
            container.addChild(trail);
            
            // Start emitting for a short time
            trail.emit = true;
            
            // Remove after a short duration
            game.timer.add(300, function() {
                trail.emit = false;
                game.timer.add(300, function() {
                    container.removeChild(trail);
                });
            });
            
            return trail;
        },
        
        // Upgrade effect
        Upgrade: function(x, y, container) {
            // Create upgrade sprite
            const upgrade = new game.AnimatedSprite('effects', ['upgrade1.png', 'upgrade2.png', 'upgrade3.png', 'upgrade4.png', 'upgrade5.png']);
            upgrade.anchor.set(0.5, 0.5);
            upgrade.position.set(x, y);
            upgrade.animationSpeed = 0.2;
            upgrade.loop = false;
            upgrade.play();
            
            // Add to container
            container.addChild(upgrade);
            
            // Particle effect
            const particles = new game.Emitter({
                textures: ['effects', 'particle.png'],
                position: { x: x, y: y },
                life: 1000,
                frequency: 10,
                speed: 50,
                scale: 0.5,
                alpha: 0.8,
                rotation: 0,
                blendMode: 'add'
            });
            particles.tint = 0x00ffff;
            
            // Add particles to container
            container.addChild(particles);
            particles.emit = true;
            
            // Remove when animation completes
            upgrade.onComplete = function() {
                container.removeChild(upgrade);
                particles.emit = false;
                game.timer.add(1000, function() {
                    container.removeChild(particles);
                });
            };
            
            return upgrade;
        },
        
        // Impact effect
        Impact: function(x, y, container) {
            // Create impact sprite
            const impact = new game.AnimatedSprite('effects', ['impact1.png', 'impact2.png', 'impact3.png']);
            impact.anchor.set(0.5, 0.5);
            impact.position.set(x, y);
            impact.animationSpeed = 0.3;
            impact.loop = false;
            impact.play();
            
            // Add to container
            container.addChild(impact);
            
            // Remove when animation completes
            impact.onComplete = function() {
                container.removeChild(impact);
            };
            
            return impact;
        },
        
        // Shockwave effect
        Shockwave: function(x, y, container) {
            // Create shockwave sprite
            const shockwave = new game.Sprite('effects', 'shockwave.png');
            shockwave.anchor.set(0.5, 0.5);
            shockwave.position.set(x, y);
            shockwave.scale.set(0.1, 0.1);
            shockwave.alpha = 0.8;
            
            // Add to container
            container.addChild(shockwave);
            
            // Add glow filter if WebGL is available
            if (game.renderer.isWebGL) {
                const glowFilter = new game.PIXI.filters.GlowFilter(15, 2, 0, 0x00ffff, 0.5);
                shockwave.filters = [glowFilter];
            }
            
            // Animate
            game.tween(shockwave.scale)
                .to({ x: 3, y: 3 }, 500)
                .start();
                
            game.tween(shockwave)
                .to({ alpha: 0 }, 500)
                .onComplete(() => {
                    container.removeChild(shockwave);
                })
                .start();
                
            return shockwave;
        },
        
        // Boss entrance effect
        BossEntrance: function(x, y, container) {
            // Create multiple effects
            
            // 1. Shockwave
            this.Shockwave(x, y, container);
            
            // 2. Explosion
            this.Explosion(x, y, container);
            
            // 3. Multiple impact effects in sequence
            for (let i = 0; i < 5; i++) {
                game.timer.add(i * 200, function() {
                    const offsetX = (Math.random() - 0.5) * 100;
                    const offsetY = (Math.random() - 0.5) * 100;
                    this.Impact(x + offsetX, y + offsetY, container);
                }.bind(this));
            }
            
            // 4. Screen shake
            game.scene.camera.shake(15, 1000);
            
            // 5. Boss warning text
            const warningText = new game.Text('BOSS INCOMING', {
                font: 'bold 48px Arial',
                fill: '#ff0000',
                stroke: '#000000',
                strokeThickness: 6,
                align: 'center'
            });
            warningText.anchor.set(0.5, 0.5);
            warningText.position.set(game.width / 2, game.height / 2);
            
            // Add to UI container instead of regular container
            game.scene.uiContainer.addChild(warningText);
            
            // Animate
            game.tween(warningText.scale)
                .to({ x: 1.2, y: 1.2 }, 200)
                .to({ x: 1, y: 1 }, 200)
                .repeat(2)
                .start();
                
            game.timer.add(2000, function() {
                game.tween(warningText)
                    .to({ alpha: 0 }, 500)
                    .onComplete(() => {
                        game.scene.uiContainer.removeChild(warningText);
                    })
                    .start();
            });
            
            return true;
        }
    };
    
});