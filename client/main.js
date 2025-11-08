import Canvas from './canvas.js';
import Socket from './websocket.js';

// --- Initialization ---
const canvasElement = document.getElementById('drawing-canvas');
const userListElement = document.getElementById('users');
const cursorContainer = document.getElementById('cursor-container');

const canvas = new Canvas(canvasElement);
const socket = new Socket();

// --- State ---
let myId = '';

// --- UI Event Listeners ---
const colorPicker = document.getElementById('color');
const widthSlider = document.getElementById('width');
const widthValue = document.getElementById('width-value');
const brushTool = document.getElementById('brush-tool');
const eraserTool = document.getElementById('eraser-tool');
const undoButton = document.getElementById('undo-button');
const redoButton = document.getElementById('redo-button');
const clearButton = document.getElementById('clear-button'); // <-- ADD THIS

colorPicker.addEventListener('change', (e) => {
  canvas.setToolProperties({ color: e.target.value });
});

widthSlider.addEventListener('input', (e) => {
  const width = e.target.value;
  widthValue.textContent = width;
  canvas.setToolProperties({ width: parseInt(width) });
});

brushTool.addEventListener('click', () => {
  canvas.setToolProperties({ tool: 'brush' });
  brushTool.classList.add('active');
  eraserTool.classList.remove('active');
});

eraserTool.addEventListener('click', () => {
  canvas.setToolProperties({ tool: 'eraser' });
  eraserTool.classList.add('active');
  brushTool.classList.remove('active');
});

undoButton.addEventListener('click', () => {
  socket.emit('undo');
});

redoButton.addEventListener('click', () => {
  socket.emit('redo');
});

clearButton.addEventListener('click', () => {
  if (confirm('Are you sure you want to clear the entire canvas for everyone?')) {
    socket.emit('clear-screen');
  }
});

// --- Canvas Event Emitter (Bridge) ---
canvasElement.addEventListener('draw-live', (e) => {
  socket.emit('draw-live', e.detail);
});

canvasElement.addEventListener('draw-end', (e) => {
  socket.emit('draw-end', e.detail);
});

canvasElement.addEventListener('mouse-move', (e) => {
  socket.emit('mouse-move', e.detail);
});


// --- Socket Event Listeners ---
socket.on('connect', () => {
  myId = socket.getId();
  console.log('Connected to server with ID:', myId);
});

socket.on('initial-state', (history) => {
  console.log('Received initial canvas state');
  canvas.redrawAll(history);
});

socket.on('redraw-all', (history) => {
  console.log('Server commanded full redraw (Undo/Redo)');
  canvas.redrawAll(history);
});

socket.on('draw-live', (data) => {
  if (data.userId !== myId) {
    canvas.drawRemote(data);
  }
});

socket.on('update-users', (users) => {
  userListElement.innerHTML = ''; 
  users.forEach(user => {
    const li = document.createElement('li');
    li.innerHTML = `
      <div class="user-color-swatch" style="background-color: ${user.color}"></div>
      ${user.name} ${user.id === myId ? '(You)' : ''}
    `;
    userListElement.appendChild(li);
  });
});

socket.on('user-cursor', (data) => {
  updateCursor(data.id, data.name, data.color, data.x, data.y);
});

socket.on('user-left', (id) => {
  removeCursor(id);
});

// --- Cursor Management ---
const cursors = new Map();

function updateCursor(id, name, color, x, y) {
  let cursorEl = cursors.get(id);
  if (!cursorEl) {
    cursorEl = document.createElement('div');
    cursorEl.className = 'user-cursor';
    cursorEl.innerHTML = `<div class="cursor-label" style="background-color: ${color}">${name}</div>`;
    
    cursorEl.style.filter = `drop-shadow(0 0 1px ${color}) invert(1) sepia(1) saturate(100) hue-rotate(${Math.random() * 360}deg)`;

    cursorContainer.appendChild(cursorEl);
    cursors.set(id, cursorEl);
  }
  
  cursorEl.style.transform = `translate(${x}px, ${y}px)`;
}

function removeCursor(id) {
  const cursorEl = cursors.get(id);
  if (cursorEl) {
    cursorEl.remove();
    cursors.delete(id);
  }
}