/**
 * SVG Neon Effects
 * Specialized SVG-based effects for neon visuals
 */
game.module(
    'game.objects.effects.svg-effects'
)
.require(
    'engine.renderer'
)
.body(function() {
    
    /**
     * SVG Neon Renderer
     * Creates SVG-based neon effects with glows
     */
    game.SVGNeonRenderer = game.Class.extend({
        /**
         * Initialize SVG Neon Renderer
         * @param {game.Container} container - Container to add effects to
         */
        init: function(container) {
            this.container = container || game.scene.stage;
            
            // Create a container for SVG elements
            this.svgContainer = document.createElement('div');
            this.svgContainer.style.position = 'absolute';
            this.svgContainer.style.top = '0';
            this.svgContainer.style.left = '0';
            this.svgContainer.style.width = game.width + 'px';
            this.svgContainer.style.height = game.height + 'px';
            this.svgContainer.style.pointerEvents = 'none';
            this.svgContainer.style.overflow = 'hidden';
            this.svgContainer.style.zIndex = '10';
            
            // Create SVG element
            this.svgElement = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            this.svgElement.setAttribute('width', '100%');
            this.svgElement.setAttribute('height', '100%');
            this.svgElement.setAttribute('viewBox', `0 0 ${game.width} ${game.height}`);
            
            // Create defs for filters
            this.defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
            this.svgElement.appendChild(this.defs);
            
            // Add base glow filter
            this._createGlowFilter('neon-glow-cyan', '#00ffff', 10, 3);
            this._createGlowFilter('neon-glow-magenta', '#ff00ff', 10, 3);
            this._createGlowFilter('neon-glow-yellow', '#ffff00', 10, 3);
            this._createGlowFilter('neon-glow-green', '#00ff00', 10, 3);
            this._createGlowFilter('neon-glow-orange', '#ff8800', 10, 3);
            this._createGlowFilter('neon-glow-red', '#ff0000', 10, 3);
            this._createGlowFilter('neon-glow-white', '#ffffff', 10, 2);
            
            // Add SVG element to container
            this.svgContainer.appendChild(this.svgElement);
            document.body.appendChild(this.svgContainer);
            
            // Store effects
            this.effects = [];
            
            // Listen for resize events to update SVG viewBox
            window.addEventListener('resize', this.resize.bind(this));
        },
        
        /**
         * Create a glow filter
         * @private
         */
        _createGlowFilter: function(id, color, blurAmount, strength) {
            const filter = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
            filter.setAttribute('id', id);
            filter.setAttribute('x', '-50%');
            filter.setAttribute('y', '-50%');
            filter.setAttribute('width', '200%');
            filter.setAttribute('height', '200%');
            
            // Create feGaussianBlur element
            const blur = document.createElementNS('http://www.w3.org/2000/svg', 'feGaussianBlur');
            blur.setAttribute('stdDeviation', blurAmount);
            blur.setAttribute('result', 'blur');
            filter.appendChild(blur);
            
            // Create feFlood element for color
            const flood = document.createElementNS('http://www.w3.org/2000/svg', 'feFlood');
            flood.setAttribute('flood-color', color);
            flood.setAttribute('result', 'color');
            filter.appendChild(flood);
            
            // Create feComposite element to combine blur and color
            const composite = document.createElementNS('http://www.w3.org/2000/svg', 'feComposite');
            composite.setAttribute('in', 'color');
            composite.setAttribute('in2', 'blur');
            composite.setAttribute('operator', 'in');
            composite.setAttribute('result', 'glow');
            filter.appendChild(composite);
            
            // Create feMerge element
            const merge = document.createElementNS('http://www.w3.org/2000/svg', 'feMerge');
            
            // Create feMergeNode elements
            for (let i = 0; i < strength; i++) {
                const mergeNode1 = document.createElementNS('http://www.w3.org/2000/svg', 'feMergeNode');
                mergeNode1.setAttribute('in', 'glow');
                merge.appendChild(mergeNode1);
            }
            
            // Add original source
            const mergeNode2 = document.createElementNS('http://www.w3.org/2000/svg', 'feMergeNode');
            mergeNode2.setAttribute('in', 'SourceGraphic');
            merge.appendChild(mergeNode2);
            
            filter.appendChild(merge);
            this.defs.appendChild(filter);
            
            return filter;
        },
        
        /**
         * Handle resize event
         */
        resize: function() {
            this.svgContainer.style.width = game.width + 'px';
            this.svgContainer.style.height = game.height + 'px';
            this.svgElement.setAttribute('viewBox', `0 0 ${game.width} ${game.height}`);
            
            // Update all effects positions
            this.effects.forEach(function(effect) {
                if (effect.update) {
                    effect.update();
                }
            });
        },
        
        /**
         * Create a neon line effect
         * @param {Object} options - Line options
         * @param {Number} options.x1 - Start X coordinate
         * @param {Number} options.y1 - Start Y coordinate
         * @param {Number} options.x2 - End X coordinate
         * @param {Number} options.y2 - End Y coordinate
         * @param {String} options.color - Line color (CSS color)
         * @param {Number} options.width - Line width
         * @param {String} options.filter - Filter ID to use
         * @returns {SVGElement} The created line element
         */
        createNeonLine: function(options) {
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', options.x1);
            line.setAttribute('y1', options.y1);
            line.setAttribute('x2', options.x2);
            line.setAttribute('y2', options.y2);
            line.setAttribute('stroke', options.color || '#00ffff');
            line.setAttribute('stroke-width', options.width || 2);
            
            if (options.filter) {
                line.setAttribute('filter', `url(#${options.filter})`);
            } else {
                // Determine filter based on color
                let filter = 'neon-glow-cyan';
                
                if (options.color) {
                    if (options.color.includes('ff00ff') || options.color.includes('magenta')) {
                        filter = 'neon-glow-magenta';
                    } else if (options.color.includes('ffff00') || options.color.includes('yellow')) {
                        filter = 'neon-glow-yellow';
                    } else if (options.color.includes('00ff00') || options.color.includes('green')) {
                        filter = 'neon-glow-green';
                    } else if (options.color.includes('ff8800') || options.color.includes('orange')) {
                        filter = 'neon-glow-orange';
                    } else if (options.color.includes('ff0000') || options.color.includes('red')) {
                        filter = 'neon-glow-red';
                    } else if (options.color.includes('ffffff') || options.color.includes('white')) {
                        filter = 'neon-glow-white';
                    }
                }
                
                line.setAttribute('filter', `url(#${filter})`);
            }
            
            this.svgElement.appendChild(line);
            this.effects.push(line);
            
            return line;
        },
        
        /**
         * Create a neon circle effect
         * @param {Object} options - Circle options
         * @param {Number} options.x - Center X coordinate
         * @param {Number} options.y - Center Y coordinate
         * @param {Number} options.radius - Circle radius
         * @param {String} options.color - Circle color (CSS color)
         * @param {Number} options.width - Stroke width
         * @param {Boolean} options.fill - Whether to fill the circle
         * @param {String} options.filter - Filter ID to use
         * @returns {SVGElement} The created circle element
         */
        createNeonCircle: function(options) {
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('cx', options.x);
            circle.setAttribute('cy', options.y);
            circle.setAttribute('r', options.radius);
            
            if (options.fill) {
                circle.setAttribute('fill', options.color || '#00ffff');
                circle.setAttribute('fill-opacity', options.fillOpacity || 0.5);
            } else {
                circle.setAttribute('fill', 'none');
                circle.setAttribute('stroke', options.color || '#00ffff');
                circle.setAttribute('stroke-width', options.width || 2);
            }
            
            if (options.filter) {
                circle.setAttribute('filter', `url(#${options.filter})`);
            } else {
                // Determine filter based on color
                let filter = 'neon-glow-cyan';
                
                if (options.color) {
                    if (options.color.includes('ff00ff') || options.color.includes('magenta')) {
                        filter = 'neon-glow-magenta';
                    } else if (options.color.includes('ffff00') || options.color.includes('yellow')) {
                        filter = 'neon-glow-yellow';
                    } else if (options.color.includes('00ff00') || options.color.includes('green')) {
                        filter = 'neon-glow-green';
                    } else if (options.color.includes('ff8800') || options.color.includes('orange')) {
                        filter = 'neon-glow-orange';
                    } else if (options.color.includes('ff0000') || options.color.includes('red')) {
                        filter = 'neon-glow-red';
                    } else if (options.color.includes('ffffff') || options.color.includes('white')) {
                        filter = 'neon-glow-white';
                    }
                }
                
                circle.setAttribute('filter', `url(#${filter})`);
            }
            
            this.svgElement.appendChild(circle);
            this.effects.push(circle);
            
            return circle;
        },
        
        /**
         * Create a neon rectangle effect
         * @param {Object} options - Rectangle options
         * @param {Number} options.x - Left coordinate
         * @param {Number} options.y - Top coordinate
         * @param {Number} options.width - Rectangle width
         * @param {Number} options.height - Rectangle height
         * @param {String} options.color - Rectangle color (CSS color)
         * @param {Number} options.strokeWidth - Stroke width
         * @param {Boolean} options.fill - Whether to fill the rectangle
         * @param {String} options.filter - Filter ID to use
         * @returns {SVGElement} The created rectangle element
         */
        createNeonRect: function(options) {
            const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            rect.setAttribute('x', options.x);
            rect.setAttribute('y', options.y);
            rect.setAttribute('width', options.width);
            rect.setAttribute('height', options.height);
            
            if (options.fill) {
                rect.setAttribute('fill', options.color || '#00ffff');
                rect.setAttribute('fill-opacity', options.fillOpacity || 0.5);
            } else {
                rect.setAttribute('fill', 'none');
                rect.setAttribute('stroke', options.color || '#00ffff');
                rect.setAttribute('stroke-width', options.strokeWidth || 2);
            }
            
            if (options.rx) rect.setAttribute('rx', options.rx);
            if (options.ry) rect.setAttribute('ry', options.ry);
            
            if (options.filter) {
                rect.setAttribute('filter', `url(#${options.filter})`);
            } else {
                // Determine filter based on color
                let filter = 'neon-glow-cyan';
                
                if (options.color) {
                    if (options.color.includes('ff00ff') || options.color.includes('magenta')) {
                        filter = 'neon-glow-magenta';
                    } else if (options.color.includes('ffff00') || options.color.includes('yellow')) {
                        filter = 'neon-glow-yellow';
                    } else if (options.color.includes('00ff00') || options.color.includes('green')) {
                        filter = 'neon-glow-green';
                    } else if (options.color.includes('ff8800') || options.color.includes('orange')) {
                        filter = 'neon-glow-orange';
                    } else if (options.color.includes('ff0000') || options.color.includes('red')) {
                        filter = 'neon-glow-red';
                    } else if (options.color.includes('ffffff') || options.color.includes('white')) {
                        filter = 'neon-glow-white';
                    }
                }
                
                rect.setAttribute('filter', `url(#${filter})`);
            }
            
            this.svgElement.appendChild(rect);
            this.effects.push(rect);
            
            return rect;
        },
        
        /**
         * Create a neon text effect
         * @param {Object} options - Text options
         * @param {Number} options.x - Left coordinate
         * @param {Number} options.y - Top coordinate
         * @param {String} options.text - Text content
         * @param {String} options.color - Text color (CSS color)
         * @param {String} options.font - Font settings (e.g. "bold 24px Arial")
         * @param {String} options.filter - Filter ID to use
         * @returns {SVGElement} The created text element
         */
        createNeonText: function(options) {
            const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            text.setAttribute('x', options.x);
            text.setAttribute('y', options.y);
            text.textContent = options.text;
            
            // Parse font string
            const fontParts = (options.font || '24px Arial').split(' ');
            let fontSize = '24px';
            let fontFamily = 'Arial';
            let fontWeight = 'normal';
            let fontStyle = 'normal';
            
            for (let i = 0; i < fontParts.length; i++) {
                if (fontParts[i].includes('px')) {
                    fontSize = fontParts[i];
                } else if (fontParts[i] === 'bold' || fontParts[i] === 'normal' || fontParts[i] === 'lighter') {
                    fontWeight = fontParts[i];
                } else if (fontParts[i] === 'italic' || fontParts[i] === 'oblique') {
                    fontStyle = fontParts[i];
                } else {
                    fontFamily = fontParts[i];
                }
            }
            
            text.style.fontSize = fontSize;
            text.style.fontFamily = fontFamily;
            text.style.fontWeight = fontWeight;
            text.style.fontStyle = fontStyle;
            text.setAttribute('fill', options.color || '#00ffff');
            
            if (options.filter) {
                text.setAttribute('filter', `url(#${options.filter})`);
            } else {
                // Determine filter based on color
                let filter = 'neon-glow-cyan';
                
                if (options.color) {
                    if (options.color.includes('ff00ff') || options.color.includes('magenta')) {
                        filter = 'neon-glow-magenta';
                    } else if (options.color.includes('ffff00') || options.color.includes('yellow')) {
                        filter = 'neon-glow-yellow';
                    } else if (options.color.includes('00ff00') || options.color.includes('green')) {
                        filter = 'neon-glow-green';
                    } else if (options.color.includes('ff8800') || options.color.includes('orange')) {
                        filter = 'neon-glow-orange';
                    } else if (options.color.includes('ff0000') || options.color.includes('red')) {
                        filter = 'neon-glow-red';
                    } else if (options.color.includes('ffffff') || options.color.includes('white')) {
                        filter = 'neon-glow-white';
                    }
                }
                
                text.setAttribute('filter', `url(#${filter})`);
            }
            
            this.svgElement.appendChild(text);
            this.effects.push(text);
            
            return text;
        },
        
        /**
         * Create a neon path effect
         * @param {Object} options - Path options
         * @param {String} options.d - Path data (SVG path d attribute)
         * @param {String} options.color - Path color (CSS color)
         * @param {Number} options.width - Stroke width
         * @param {Boolean} options.fill - Whether to fill the path
         * @param {String} options.filter - Filter ID to use
         * @returns {SVGElement} The created path element
         */
        createNeonPath: function(options) {
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', options.d);
            
            if (options.fill) {
                path.setAttribute('fill', options.color || '#00ffff');
                path.setAttribute('fill-opacity', options.fillOpacity || 0.5);
            } else {
                path.setAttribute('fill', 'none');
                path.setAttribute('stroke', options.color || '#00ffff');
                path.setAttribute('stroke-width', options.width || 2);
            }
            
            if (options.filter) {
                path.setAttribute('filter', `url(#${options.filter})`);
            } else {
                // Determine filter based on color
                let filter = 'neon-glow-cyan';
                
                if (options.color) {
                    if (options.color.includes('ff00ff') || options.color.includes('magenta')) {
                        filter = 'neon-glow-magenta';
                    } else if (options.color.includes('ffff00') || options.color.includes('yellow')) {
                        filter = 'neon-glow-yellow';
                    } else if (options.color.includes('00ff00') || options.color.includes('green')) {
                        filter = 'neon-glow-green';
                    } else if (options.color.includes('ff8800') || options.color.includes('orange')) {
                        filter = 'neon-glow-orange';
                    } else if (options.color.includes('ff0000') || options.color.includes('red')) {
                        filter = 'neon-glow-red';
                    } else if (options.color.includes('ffffff') || options.color.includes('white')) {
                        filter = 'neon-glow-white';
                    }
                }
                
                path.setAttribute('filter', `url(#${filter})`);
            }
            
            this.svgElement.appendChild(path);
            this.effects.push(path);
            
            return path;
        },
        
        /**
         * Create a grid pattern background effect
         * @param {Object} options - Grid options
         * @param {Number} options.width - Grid width
         * @param {Number} options.height - Grid height
         * @param {Number} options.cellSize - Grid cell size
         * @param {String} options.color - Grid color (CSS color)
         * @param {Number} options.thickness - Grid line thickness
         * @returns {SVGElement} The created grid element
         */
        createNeonGrid: function(options) {
            const grid = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            
            const width = options.width || game.width;
            const height = options.height || game.height;
            const cellSize = options.cellSize || 50;
            const color = options.color || '#00ffff';
            const thickness = options.thickness || 1;
            
            // Create horizontal lines
            for (let y = 0; y <= height; y += cellSize) {
                const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                line.setAttribute('x1', 0);
                line.setAttribute('y1', y);
                line.setAttribute('x2', width);
                line.setAttribute('y2', y);
                line.setAttribute('stroke', color);
                line.setAttribute('stroke-width', thickness);
                line.setAttribute('opacity', 0.3);
                
                grid.appendChild(line);
            }
            
            // Create vertical lines
            for (let x = 0; x <= width; x += cellSize) {
                const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                line.setAttribute('x1', x);
                line.setAttribute('y1', 0);
                line.setAttribute('x2', x);
                line.setAttribute('y2', height);
                line.setAttribute('stroke', color);
                line.setAttribute('stroke-width', thickness);
                line.setAttribute('opacity', 0.3);
                
                grid.appendChild(line);
            }
            
            // Apply filter
            let filter = 'neon-glow-cyan';
            
            if (color.includes('ff00ff') || color.includes('magenta')) {
                filter = 'neon-glow-magenta';
            } else if (color.includes('ffff00') || color.includes('yellow')) {
                filter = 'neon-glow-yellow';
            } else if (color.includes('00ff00') || color.includes('green')) {
                filter = 'neon-glow-green';
            } else if (color.includes('ff8800') || color.includes('orange')) {
                filter = 'neon-glow-orange';
            } else if (color.includes('ff0000') || color.includes('red')) {
                filter = 'neon-glow-red';
            } else if (color.includes('ffffff') || color.includes('white')) {
                filter = 'neon-glow-white';
            }
            
            grid.setAttribute('filter', `url(#${filter})`);
            
            this.svgElement.appendChild(grid);
            this.effects.push(grid);
            
            return grid;
        },
        
        /**
         * Remove an effect from the renderer
         * @param {SVGElement} effect - The effect to remove
         */
        removeEffect: function(effect) {
            if (!effect) return;
            
            // Remove from SVG element
            this.svgElement.removeChild(effect);
            
            // Remove from effects array
            const index = this.effects.indexOf(effect);
            if (index !== -1) {
                this.effects.splice(index, 1);
            }
        },
        
        /**
         * Remove all effects
         */
        removeAllEffects: function() {
            // Remove all child nodes except defs
            const children = Array.from(this.svgElement.childNodes);
            for (let i = 0; i < children.length; i++) {
                if (children[i] !== this.defs) {
                    this.svgElement.removeChild(children[i]);
                }
            }
            
            // Clear effects array
            this.effects = [];
        },
        
        /**
         * Destroy the renderer
         */
        destroy: function() {
            // Remove SVG container from document
            if (this.svgContainer.parentNode) {
                this.svgContainer.parentNode.removeChild(this.svgContainer);
            }
            
            // Remove resize listener
            window.removeEventListener('resize', this.resize);
            
            // Clear effects array
            this.effects = [];
        }
    });
    
});