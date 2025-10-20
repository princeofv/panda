/**
 * Menu Scene
 * Main menu for the game with options to play, view leaderboard, etc.
 */
game.module(
    'game.scenes.menu'
)
.require(
    'engine.scene'
)
.body(function() {
    
    game.createScene('Menu', {
        backgroundColor: 0x000000,
        
        init: function() {
            console.log('Menu scene initialized');
            
            // Play menu music
            game.audio.playMusic('music-menu', true);
            
            // Create background with parallax effect
            this.createBackground();
            
            // Create menu UI
            this.createUI();
            
            // Create neon effects
            this.createNeonEffects();
            
            // Add button interactions
            this.addInteractions();
        },
        
        createBackground: function() {
            this.backgroundContainer = new game.Container();
            this.stage.addChild(this.backgroundContainer);
            
            // Create parallax background layers
            this.bgLayers = [];
            
            for (let i = 1; i <= game.CONFIG.LEVEL.BACKGROUND_LAYERS; i++) {
                const layer = new game.TilingSprite('background-' + i, game.width, game.height);
                layer.speed = (i / game.CONFIG.LEVEL.BACKGROUND_LAYERS) * 0.5;
                this.backgroundContainer.addChild(layer);
                this.bgLayers.push(layer);
            }
        },
        
        createUI: function() {
            this.uiContainer = new game.Container();
            this.stage.addChild(this.uiContainer);
            
            // Game title
            this.title = new game.Text('CYBER ROGUE', {
                font: 'bold 80px Arial',
                fill: '#00ffff',
                stroke: '#003333',
                strokeThickness: 10,
                align: 'center'
            });
            this.title.anchor.set(0.5, 0.5);
            this.title.position.set(game.width / 2, game.height * 0.2);
            this.uiContainer.addChild(this.title);
            
            // Subtitle
            this.subtitle = new game.Text('A ROGUE AI IN A CYBERPUNK WORLD', {
                font: '24px Arial',
                fill: '#ffffff',
                align: 'center'
            });
            this.subtitle.anchor.set(0.5, 0.5);
            this.subtitle.position.set(game.width / 2, game.height * 0.28);
            this.uiContainer.addChild(this.subtitle);
            
            // Create menu buttons
            this.createMenuButtons();
            
            // Version text
            this.versionText = new game.Text('v' + game.version, {
                font: '16px Arial',
                fill: '#666666',
                align: 'right'
            });
            this.versionText.anchor.set(1, 1);
            this.versionText.position.set(game.width - 10, game.height - 10);
            this.uiContainer.addChild(this.versionText);
        },
        
        createMenuButtons: function() {
            const buttonData = [
                { text: 'PLAY', action: this.startGame.bind(this), y: 0.45 },
                { text: 'TUTORIAL', action: this.startTutorial.bind(this), y: 0.55 },
                { text: 'LEADERBOARD', action: this.showLeaderboard.bind(this), y: 0.65 },
                { text: 'SETTINGS', action: this.showSettings.bind(this), y: 0.75 }
            ];
            
            this.buttons = [];
            
            buttonData.forEach(data => {
                // Button background
                const button = new game.Graphics();
                button.beginFill(0x000033, 0.6);
                button.lineStyle(2, 0x00ffff, 1);
                button.drawRect(0, 0, 300, 60);
                button.endFill();
                button.position.set(game.width / 2 - 150, game.height * data.y);
                button.interactive = true;
                button.buttonMode = true;
                this.uiContainer.addChild(button);
                
                // Button text
                const text = new game.Text(data.text, {
                    font: 'bold 28px Arial',
                    fill: '#ffffff',
                    align: 'center'
                });
                text.anchor.set(0.5, 0.5);
                text.position.set(game.width / 2, game.height * data.y + 30);
                this.uiContainer.addChild(text);
                
                // Store button data for interactions
                this.buttons.push({
                    graphics: button,
                    text: text,
                    action: data.action
                });
                
                // Button hover effects
                button.mouseover = function() {
                    text.style.fill = '#00ffff';
                    game.tween(button.scale)
                        .to({ x: 1.05, y: 1.05 }, 200)
                        .start();
                };
                
                button.mouseout = function() {
                    text.style.fill = '#ffffff';
                    game.tween(button.scale)
                        .to({ x: 1, y: 1 }, 200)
                        .start();
                };
                
                button.click = button.tap = data.action;
            });
        },
        
        createNeonEffects: function() {
            // Add neon glow to title using filters
            if (game.renderer.isWebGL) {
                const titleGlow = new game.PIXI.filters.GlowFilter(15, 2, 0, 0x00ffff, 0.5);
                this.title.filters = [titleGlow];
                
                // Add scanline effect over everything
                this.scanlines = new game.Graphics();
                this.scanlines.beginFill(0x000000, 0.1);
                for (let i = 0; i < game.height; i += 4) {
                    this.scanlines.drawRect(0, i, game.width, 2);
                }
                this.scanlines.endFill();
                this.stage.addChild(this.scanlines);
            }
            
            // Create animated neon border
            this.createAnimatedBorder();
        },
        
        createAnimatedBorder: function() {
            this.border = new game.Graphics();
            this.border.lineStyle(2, 0x00ffff, 1);
            this.border.drawRect(10, 10, game.width - 20, game.height - 20);
            this.stage.addChild(this.border);
            
            // Animate border color
            this.borderTween = game.tween(this.border)
                .to({ alpha: 0.3 }, 1500)
                .to({ alpha: 1 }, 1500)
                .loop()
                .start();
        },
        
        addInteractions: function() {
            // Make title interactive
            this.title.interactive = true;
            this.title.buttonMode = true;
            this.title.click = this.title.tap = () => {
                game.audio.playSound('sfx-melee');
                
                // Add some interactive effect on title click
                game.tween(this.title.scale)
                    .to({ x: 1.2, y: 1.2 }, 100)
                    .to({ x: 1, y: 1 }, 300)
                    .start();
            };
        },
        
        update: function() {
            // Update parallax background
            this.bgLayers.forEach(layer => {
                layer.tilePosition.x -= layer.speed;
            });
        },
        
        startGame: function() {
            game.audio.playSound('sfx-powerup');
            game.system.setScene('Game');
        },
        
        startTutorial: function() {
            game.audio.playSound('sfx-hit');
            game.system.setScene('Tutorial');
        },
        
        showLeaderboard: function() {
            game.audio.playSound('sfx-hit');
            game.system.setScene('Leaderboard');
        },
        
        showSettings: function() {
            game.audio.playSound('sfx-hit');
            // We could create a settings scene, but for now just toggle music as an example
            if (game.audio.musicVolume > 0) {
                game.audio.musicVolume = 0;
                this.buttons[3].text.text = 'SETTINGS (MUSIC: OFF)';
            } else {
                game.audio.musicVolume = 1;
                this.buttons[3].text.text = 'SETTINGS (MUSIC: ON)';
            }
        }
    });
    
});