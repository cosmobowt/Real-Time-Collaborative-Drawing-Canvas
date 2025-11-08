// Manages the server-side state of the canvas
class DrawingState {
  constructor() {
    this.drawingHistory = [];
    this.redoStack = [];
  }

  /**
   * Adds a completed stroke to the history.
   * This action clears the redo stack.
   * @param {object} stroke - The stroke object to add.
   */
  addStroke(stroke) {
    this.drawingHistory.push(stroke);
    this.redoStack = [];
    console.log(`Stroke added. History size: ${this.drawingHistory.length}`);
  }

  /**
   * Undoes the last stroke, moving it to the redo stack.
   * @returns {boolean} - True if an undo operation was successful.
   */
  undo() {
    if (this.drawingHistory.length > 0) {
      const lastStroke = this.drawingHistory.pop();
      this.redoStack.push(lastStroke);
      console.log(`Undo. History size: ${this.drawingHistory.length}, Redo size: ${this.redoStack.length}`);
      return true;
    }
    return false;
  }

  /**
   * Redoes the last undone stroke, moving it from the redo stack back to history.
   * @returns {boolean} - True if a redo operation was successful.
   */
  redo() {
    if (this.redoStack.length > 0) {
      const nextStroke = this.redoStack.pop();
      this.drawingHistory.push(nextStroke);
      console.log(`Redo. History size: ${this.drawingHistory.length}, Redo size: ${this.redoStack.length}`);
      return true;
    }
    return false;
  }

  /**
   * Gets the complete drawing history.
   * @returns {Array<object>} - The array of stroke objects.
   */
  getHistory() {
    return this.drawingHistory;
  }

  clearAll() {
    this.drawingHistory = [];
    this.redoStack = [];
    console.log('Canvas cleared by user.');
  }
}



module.exports = DrawingState;