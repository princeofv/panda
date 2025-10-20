/**
 * Combo System
 * Handles player combo tracking and multipliers
 */
game.module(
    'game.utils.combo-system'
)
.body(function() {
    
    game.createClass('ComboSystem', {
        init: function() {
            // Initialize combo properties
            this.combo = 1;
            this.decayTime = game.CONFIG.COMBO.DECAY_TIME;
            this.lastComboTime = game.system.now;
            this.multiplierSteps = game.CONFIG.COMBO.MULTIPLIER_STEPS;
            this.comboText = null;
            this.comboTimer = null;
        },
        
        update: function() {
            // Check for combo decay
            if (this.combo > 1) {
                const currentTime = game.system.now;
                const timeSinceCombo = currentTime - this.lastComboTime;
                
                if (timeSinceCombo >= this.decayTime) {
                    this.resetCombo();
                }
                
                // Update combo text position if it exists
                if (this.comboText) {
                    // Position above player
                    this.comboText.position.x = game.scene.player.sprite.position.x;
                    this.comboText.position.y = game.scene.player.sprite.position.y - 70;
                    
                    // Scale based on remaining time
                    const remainingTimeRatio = 1 - (timeSinceCombo / this.decayTime);
                    if (remainingTimeRatio < 0.3) {
                        this.comboText.alpha = remainingTimeRatio * 3;
                        this.comboText.scale.set(0.8 + (Math.sin(currentTime * 0.02) * 0.2));
                    }
                }
            }
        },
        
        incrementCombo: function() {
            // Increment combo count
            this.combo++;
            
            // Update last combo time
            this.lastComboTime = game.system.now;
            
            // Create or update combo text effect
            this.createComboText();
            
            // Play combo sound if combo reaches certain thresholds
            if (this.combo === 5 || this.combo === 10 || this.combo === 20 || this.combo === 50 || this.combo === 100) {
                game.audio.playSound('sfx-powerup');
            }
        },
        
        resetCombo: function() {
            // Reset combo to 1
            if (this.combo > 1) {
                this.combo = 1;
                
                // Remove combo text
                if (this.comboText && this.comboText.parent) {
                    this.comboText.parent.removeChild(this.comboText);
                    this.comboText = null;
                }
                
                // Clear combo timer
                if (this.comboTimer) {
                    game.timer.remove(this.comboTimer);
                    this.comboTimer = null;
                }
            }
        },
        
        getMultiplier: function() {
            // Calculate score multiplier based on combo level
            const comboLevel = Math.min(
                Math.floor(this.combo / 5),
                this.multiplierSteps.length - 1
            );
            
            return this.multiplierSteps[comboLevel];
        },
        
        createComboText: function() {
            // Get combo color
            const color = this.getComboColor();
            
            // Position above player
            const posX = game.scene.player.sprite.position.x;
            const posY = game.scene.player.sprite.position.y - 70;
            
            // Use the effects manager to create combo effect
            if (game.scene.effects) {
                // Create combo visual effect based on combo level
                game.scene.effects.createComboEffect(
                    posX,
                    posY,
                    this.combo
                );
                
                // Add screen effects for high combos
                if (this.combo >= 10) {
                    // Screen shake for high combos
                    if (game.scene.camera) {
                        const intensity = Math.min(this.combo / 10, 5);
                        game.scene.camera.shake(intensity, 200);
                    }
                    
                    // Add additional effects for very high combos
                    if (this.combo >= 20) {
                        // Shockwave effect
                        game.scene.effects.createNeonCircle({
                            x: posX,
                            y: posY,
                            radius: 5,
                            color: color,
                            width: 3,
                            fill: false
                        });
                        
                        // Animate shockwave
                        let radius = 5;
                        const circle = game.scene.effects.svgEffects.createNeonCircle({
                            x: posX,
                            y: posY,
                            radius: radius,
                            color: color,
                            width: 2
                        });
                        
                        const expandInterval = setInterval(() => {
                            radius += 15;
                            circle.setAttribute('r', radius);
                            circle.setAttribute('opacity', (1 - radius / 200).toFixed(2));
                            
                            if (radius >= 200) {
                                clearInterval(expandInterval);
                                game.scene.effects.svgEffects.removeEffect(circle);
                            }
                        }, 30);
                    }
                }
            }
            
            // Create text if it doesn't exist
            if (!this.comboText) {
                this.comboText = new game.Text('COMBO x' + this.combo, {
                    font: 'bold 24px Arial',
                    fill: color,
                    stroke: '#000000',
                    strokeThickness: 4,
                    align: 'center'
                });
                this.comboText.anchor.set(0.5, 0.5);
                
                // Add to effects container
                game.scene.uiContainer.addChild(this.comboText);
            } else {
                // Update existing text
                this.comboText.text = 'COMBO x' + this.combo;
                this.comboText.style.fill = color;
                
                // Reset properties
                this.comboText.alpha = 1;
                this.comboText.scale.set(1);
            }
            
            // Position above player
            this.comboText.position.x = posX;
            this.comboText.position.y = posY;
            
            // Animate text
            game.tween(this.comboText.scale)
                .to({ x: 1.5, y: 1.5 }, 100)
                .to({ x: 1, y: 1 }, 200)
                .start();
        },
        
        getComboColor: function() {
            // Return color based on combo level
            if (this.combo >= 50) return '#ff00ff';
            if (this.combo >= 20) return '#ff0000';
            if (this.combo >= 10) return '#ffff00';
            if (this.combo >= 5) return '#00ffff';
            return '#ffffff';
        }
    });
    
});