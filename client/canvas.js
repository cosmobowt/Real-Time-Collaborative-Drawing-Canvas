export default class Canvas {
    constructor(canvasElement) {
        this.canvas = canvasElement;
        this.ctx = this.canvas.getContext('2d');

        // State
        this.isDrawing = false;
        this.currentStroke = null;
        this.remoteStrokes = new Map(); // For live preview of OTHERS drawing
        this.drawingHistory = []; // For our "nuke and redraw"

        // Tool Properties
        this.tool = 'brush';
        this.color = '#000000';
        this.width = 5;

        // Set initial canvas size and attach listeners
        this.resizeCanvas();
        this.attachListeners();

        this.ctx = this.canvas.getContext('2d');
        this.eraserCursor = document.getElementById('eraser-cursor'); // <-- ADD THIS
    }

    updateEraserCursorSize() {
        if (this.tool !== 'eraser') return;
        const size = this.width;
        this.eraserCursor.style.width = `${size}px`;
        this.eraserCursor.style.height = `${size}px`;
    }

    resizeCanvas() {
        // Set internal resolution
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        // Ensure display size matches
        this.canvas.style.width = `${window.innerWidth}px`;
        this.canvas.style.height = `${window.innerHeight}px`;
        // Redraw history on resize
        this.redrawAll(this.drawingHistory);
    }


    attachListeners() {
        
        window.addEventListener('resize', () => this.resizeCanvas());
        this.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        this.canvas.addEventListener('mouseup', (e) => this.onMouseUp(e));
        this.canvas.addEventListener('mouseout', (e) => {
            this.onMouseUp(e);
            this.eraserCursor.style.display = 'none'; 
        });

       
        this.canvas.addEventListener('mouseover', () => {
            if (this.tool === 'eraser') {
                this.eraserCursor.style.display = 'block';
            }
        });

        this.canvas.addEventListener('touchstart', (e) => this.onMouseDown(e.touches[0]));
        this.canvas.addEventListener('touchmove', (e) => this.onMouseMove(e.touches[0]));
        this.canvas.addEventListener('touchend', (e) => this.onMouseUp(e.changedTouches[0]));
    }

    // --- Tool Management ---
    setToolProperties(props) {
        if (props.color) this.color = props.color;
        if (props.width) this.width = props.width;
        if (props.tool) this.tool = props.tool;

        if (this.tool === 'eraser') {
            this.canvas.style.cursor = 'none'; 
            this.eraserCursor.style.display = 'block';
            this.updateEraserCursorSize();
        } else {
            this.canvas.style.cursor = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2D/svg' width='24' height='24'%3E%3Cline x1='12' y1='0' x2='12' y2='24' stroke='black' stroke-width='1'/%3E%3Cline x1='0' y1='12' x2='24' y2='12' stroke='black' stroke-width='1'/%3E%3C/svg%3E\") 12 12, crosshair";
            this.eraserCursor.style.display = 'none';
        }

        if (props.width) {
            this.updateEraserCursorSize();
        }

    }
    onMouseDown(e) {
        this.isDrawing = true;
        const { x, y } = this.getCoords(e);

        this.currentStroke = {
            tool: this.tool,
            color: this.color,
            width: this.width,
            points: [{ x, y }] 
        };

        this.emitEvent('draw-live', { type: 'start', x, y, ...this.currentStroke });
    }

    onMouseMove(e) {

        this.eraserCursor.style.left = `${e.clientX}px`;
        this.eraserCursor.style.top = `${e.clientY}px`;
        const { x, y } = this.getCoords(e);

        this.emitEvent('mouse-move', { x, y });

        if (!this.isDrawing) return;

        const lastPoint = this.currentStroke.points[this.currentStroke.points.length - 1];

        this.applyStrokeStyle(this.currentStroke);
        this.ctx.beginPath();
        this.ctx.moveTo(lastPoint.x, lastPoint.y);
        this.ctx.lineTo(x, y);
        this.ctx.stroke();

        this.currentStroke.points.push({ x, y });

        this.emitEvent('draw-live', { type: 'draw', x, y });
    }

    onMouseUp(e) {
        if (!this.isDrawing) return;
        this.isDrawing = false;

        this.emitEvent('draw-live', { type: 'end' });

        this.emitEvent('draw-end', this.currentStroke);

        this.drawingHistory.push(this.currentStroke);
        this.currentStroke = null;
    }

    // --- Drawing Functions ---

    /**
     * Main function to redraw the entire canvas from history.
     * This is the "Nuke and Redraw" function.
     * @param {Array<object>} history - The complete array of stroke objects from server.
     */
    redrawAll(history) {
        this.drawingHistory = history;

        // 1. Nuke
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // 2. Redraw
        history.forEach(stroke => {
            this.drawStroke(stroke);
        });

        // 3. Redraw any *live* remote strokes
        this.remoteStrokes.forEach(stroke => {
            this.drawStroke(stroke);
        });
    }

    /**
     * Draws a single, complete stroke object.
     * @param {object} stroke - The stroke object.
     */
    drawStroke(stroke) {
        if (!stroke || stroke.points.length === 0) return;

        this.applyStrokeStyle(stroke);
        this.ctx.beginPath();
        this.ctx.moveTo(stroke.points[0].x, stroke.points[0].y);

        for (let i = 1; i < stroke.points.length; i++) {
            this.ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
        }
        this.ctx.stroke();
        this.ctx.closePath();

        this.ctx.globalCompositeOperation = 'source-over';
    }

    /**
     * Handles drawing *remote* live events (from other users).
     */
    /**
     * Handles drawing *remote* live events (from other users).
     * This is the corrected, "concurrency-safe" version.
     */
    drawRemote(data) {
        const { userId, type, x, y } = data;
        let stroke = this.remoteStrokes.get(userId);

        if (type === 'start') {
            stroke = {
                tool: data.tool,
                color: data.color,
                width: data.width,
                points: [{ x, y }] 
            };
            this.remoteStrokes.set(userId, stroke);

        } else if (type === 'draw' && stroke) {
            // This is the self-contained drawing operation
            const lastPoint = stroke.points[stroke.points.length - 1];

            this.applyStrokeStyle(stroke);
            this.ctx.beginPath();
            this.ctx.moveTo(lastPoint.x, lastPoint.y);
            this.ctx.lineTo(x, y);
            this.ctx.stroke();

            stroke.points.push({ x, y });

        } else if (type === 'end' && stroke) {
            this.remoteStrokes.delete(userId);
            this.drawingHistory.push(stroke);
        }
    }
    // --- Helpers ---
    getCoords(e) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    }

    applyStrokeStyle(stroke) {
        this.ctx.globalCompositeOperation = stroke.tool === 'eraser' ? 'destination-out' : 'source-over';
        this.ctx.strokeStyle = stroke.color;
        this.ctx.lineWidth = stroke.width;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
    }

    emitEvent(eventName, detail) {
        const event = new CustomEvent(eventName, { detail });
        this.canvas.dispatchEvent(event);
    }
}