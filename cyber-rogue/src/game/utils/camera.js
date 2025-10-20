/**
 * Camera System
 * Handles camera movement, shake and other effects
 */
game.module(
    'game.utils.camera'
)
.body(function() {
    
    game.createClass('Camera', {
        init: function() {
            // Camera position
            this.position = { x: 0, y: 0 };
            
            // Target to follow
            this.target = null;
            
            // Camera settings
            this.lerp = 0.1; // Smoothing factor
            this.bounds = null;
            this.offset = { x: 0, y: 0 };
            
            // Shake properties
            this.shaking = false;
            this.shakeIntensity = 0;
            this.shakeDuration = 0;
            this.shakeStart = 0;
        },
        
        follow: function(target) {
            this.target = target;
            
            // Initial position at target
            if (target) {
                this.position.x = target.sprite.position.x;
                this.position.y = target.sprite.position.y;
                this.applyToContainer();
            }
        },
        
        setBounds: function(x, y, width, height) {
            this.bounds = {
                x: x,
                y: y,
                width: width,
                height: height
            };
        },
        
        update: function() {
            // Follow target if set
            if (this.target && this.target.sprite) {
                this.followTarget();
            }
            
            // Update camera shake
            this.updateShake();
            
            // Apply camera position to game container
            this.applyToContainer();
        },
        
        followTarget: function() {
            // Calculate target position
            const targetX = this.target.sprite.position.x + this.offset.x;
            const targetY = this.target.sprite.position.y + this.offset.y;
            
            // Smoothly move towards target
            this.position.x += (targetX - this.position.x) * this.lerp;
            this.position.y += (targetY - this.position.y) * this.lerp;
            
            // Apply bounds if set
            if (this.bounds) {
                // Calculate camera view limits based on game size
                const halfWidth = game.width / 2;
                const halfHeight = game.height / 2;
                
                // Clamp camera position
                this.position.x = Math.max(this.bounds.x + halfWidth, this.position.x);
                this.position.x = Math.min(this.bounds.x + this.bounds.width - halfWidth, this.position.x);
                this.position.y = Math.max(this.bounds.y + halfHeight, this.position.y);
                this.position.y = Math.min(this.bounds.y + this.bounds.height - halfHeight, this.position.y);
            }
        },
        
        applyToContainer: function() {
            // Get the game container
            const container = game.scene.gameContainer;
            if (!container) return;
            
            // Calculate shake offset
            let shakeOffsetX = 0;
            let shakeOffsetY = 0;
            
            if (this.shaking) {
                const currentIntensity = this.getCurrentShakeIntensity();
                shakeOffsetX = (Math.random() * 2 - 1) * currentIntensity;
                shakeOffsetY = (Math.random() * 2 - 1) * currentIntensity;
            }
            
            // Position container to center camera on target
            container.position.x = Math.round(game.width / 2 - this.position.x + shakeOffsetX);
            container.position.y = Math.round(game.height / 2 - this.position.y + shakeOffsetY);
        },
        
        shake: function(intensity, duration) {
            this.shaking = true;
            this.shakeIntensity = intensity || 5;
            this.shakeDuration = duration || 500;
            this.shakeStart = game.system.now;
        },
        
        updateShake: function() {
            if (!this.shaking) return;
            
            // Check if shake has ended
            const currentTime = game.system.now;
            if (currentTime - this.shakeStart >= this.shakeDuration) {
                this.shaking = false;
                return;
            }
        },
        
        getCurrentShakeIntensity: function() {
            // Calculate intensity based on remaining time
            const currentTime = game.system.now;
            const elapsedTime = currentTime - this.shakeStart;
            const remaining = 1 - (elapsedTime / this.shakeDuration);
            
            return this.shakeIntensity * remaining;
        },
        
        screenToWorld: function(x, y) {
            // Convert screen coordinates to world coordinates
            return {
                x: x - game.width / 2 + this.position.x,
                y: y - game.height / 2 + this.position.y
            };
        },
        
        worldToScreen: function(x, y) {
            // Convert world coordinates to screen coordinates
            return {
                x: x + game.width / 2 - this.position.x,
                y: y + game.height / 2 - this.position.y
            };
        }
    });
    
});