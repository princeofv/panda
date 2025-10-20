/**
 * Preload Scene
 * Loads all game assets and displays a loading screen
 */
game.module(
    'game.scenes.preload'
)
.require(
    'engine.scene'
)
.body(function() {
    
    game.createScene('Preload', {
        backgroundColor: 0x000000,
        
        init: function() {
            console.log('Preload scene initialized');
            
            // Create loading screen
            this.createLoadingScreen();
            
            // Load all game assets
            this.loadAssets();
        },
        
        createLoadingScreen: function() {
            // Create background
            this.loadingBg = new game.Sprite('loading-background');
            this.loadingBg.anchor.set(0.5);
            this.loadingBg.position.set(game.width / 2, game.height / 2);
            this.stage.addChild(this.loadingBg);
            
            // Create logo
            this.logo = new game.Sprite('loading-logo');
            this.logo.anchor.set(0.5);
            this.logo.position.set(game.width / 2, game.height / 2 - 100);
            this.stage.addChild(this.logo);
            
            // Create loading text
            this.loadingText = new game.Text('LOADING...', {
                font: 'bold 30px Arial',
                fill: '#00ffff',
                stroke: '#003333',
                strokeThickness: 6,
                align: 'center'
            });
            this.loadingText.anchor.set(0.5);
            this.loadingText.position.set(game.width / 2, game.height / 2 + 100);
            this.stage.addChild(this.loadingText);
            
            // Create loading bar
            this.loadingBarBg = new game.Graphics();
            this.loadingBarBg.beginFill(0x333333);
            this.loadingBarBg.drawRect(0, 0, 400, 30);
            this.loadingBarBg.position.set(game.width / 2 - 200, game.height / 2 + 150);
            this.stage.addChild(this.loadingBarBg);
            
            this.loadingBar = new game.Graphics();
            this.loadingBar.beginFill(0x00ffff);
            this.loadingBar.drawRect(0, 0, 400, 30);
            this.loadingBar.scale.x = 0;
            this.loadingBar.position.set(game.width / 2 - 200, game.height / 2 + 150);
            this.stage.addChild(this.loadingBar);
            
            // Neon glow filter for loading bar
            if (game.renderer.isWebGL) {
                const glowFilter = new game.PIXI.filters.GlowFilter(15, 2, 0, 0x00ffff, 0.5);
                this.loadingBar.filters = [glowFilter];
            }
        },
        
        loadAssets: function() {
            // Player assets
            game.loader.add('player', 'src/game/assets/images/player/player.json');
            game.loader.add('player-melee', 'src/game/assets/images/player/melee.json');
            game.loader.add('player-ranged', 'src/game/assets/images/player/ranged.json');
            
            // Enemy assets
            game.loader.add('enemy-basic', 'src/game/assets/images/enemies/basic.json');
            game.loader.add('enemy-ranged', 'src/game/assets/images/enemies/ranged.json');
            game.loader.add('enemy-boss', 'src/game/assets/images/enemies/boss.json');
            
            // Weapon assets
            game.loader.add('weapons', 'src/game/assets/images/weapons/weapons.json');
            game.loader.add('bullets', 'src/game/assets/images/weapons/bullets.json');
            
            // Background assets
            for (let i = 1; i <= game.CONFIG.LEVEL.BACKGROUND_LAYERS; i++) {
                game.loader.add('background-' + i, 'src/game/assets/images/background/layer-' + i + '.png');
            }
            
            // UI assets
            game.loader.add('ui', 'src/game/assets/images/ui/ui.json');
            
            // Effects assets
            game.loader.add('effects', 'src/game/assets/images/effects/effects.json');
            
            // Audio assets
            game.loader.add('music-menu', 'src/game/assets/audio/music/menu.mp3');
            game.loader.add('music-game', 'src/game/assets/audio/music/game.mp3');
            game.loader.add('music-boss', 'src/game/assets/audio/music/boss.mp3');
            game.loader.add('sfx-melee', 'src/game/assets/audio/sfx/melee.mp3');
            game.loader.add('sfx-shoot', 'src/game/assets/audio/sfx/shoot.mp3');
            game.loader.add('sfx-hit', 'src/game/assets/audio/sfx/hit.mp3');
            game.loader.add('sfx-explosion', 'src/game/assets/audio/sfx/explosion.mp3');
            game.loader.add('sfx-powerup', 'src/game/assets/audio/sfx/powerup.mp3');
            
            // Start loading
            game.loader.onProgress = this.onProgress.bind(this);
            game.loader.onComplete = this.onComplete.bind(this);
            game.loader.start();
        },
        
        onProgress: function(progress) {
            // Update loading bar
            this.loadingBar.scale.x = progress / 100;
            this.loadingText.text = 'LOADING... ' + Math.round(progress) + '%';
        },
        
        onComplete: function() {
            console.log('All assets loaded');
            
            // Animate logo and proceed to menu after a short delay
            game.tween(this.logo)
                .to({ rotation: Math.PI * 2 }, 500)
                .easing('Quadratic.Out')
                .start();
                
            // Show completed text
            this.loadingText.text = 'PRESS TO START';
            
            // Add click/tap event to proceed
            this.stage.interactive = true;
            this.stage.click = this.stage.tap = this.gotoMenu.bind(this);
            
            // Auto proceed after 3 seconds if no interaction
            this.timer = game.timer.add(3000, this.gotoMenu.bind(this));
        },
        
        gotoMenu: function() {
            if (this.timer) game.timer.remove(this.timer);
            game.system.setScene('Menu');
        }
    });
    
});