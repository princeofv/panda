/**
 * Boot Scene
 * First scene loaded when game starts
 * Initializes basic game settings and transitions to the Preload scene
 */
game.module(
    'game.scenes.boot'
)
.require(
    'engine.scene'
)
.body(function() {
    
    game.createScene('Boot', {
        init: function() {
            console.log('Boot scene initialized');
            
            // Set up the game renderer
            game.renderer.resize(true);
            
            // Enable touch on mobile devices
            if (game.device.mobile) {
                game.input.touchable = true;
            }
            
            // Initialize game analytics
            this.initAnalytics();
            
            // Configure audio
            this.configureAudio();
            
            // Load minimal assets required for loading screen
            this.loadAssets();
        },
        
        loadAssets: function() {
            // Load only the assets needed for the preloader
            game.loader.add('loading-logo', 'src/game/assets/images/ui/logo.png');
            game.loader.add('loading-background', 'src/game/assets/images/ui/loading-background.png');
            
            // Start loading and go to preload when done
            game.loader.start(this.onAssetsLoaded.bind(this));
        },
        
        onAssetsLoaded: function() {
            // Move to the preload scene which will load the rest of the game
            game.system.setScene('Preload');
        },
        
        configureAudio: function() {
            // Set up audio system
            game.audio.enabled = true;
            game.audio.volume = 0.8;
        },
        
        initAnalytics: function() {
            // Initialize analytics if available
            if (typeof game.analytics !== 'undefined') {
                game.analytics.init('CyberRogue', game.version);
                game.analytics.event('game', 'start');
            }
        }
    });
    
});