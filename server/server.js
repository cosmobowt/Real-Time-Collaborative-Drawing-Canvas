const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const DrawingState = require('./drawing-state.js');
const UserManagement = require('./user-management.js');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const drawingState = new DrawingState();
const userManagement = new UserManagement();

// Serve static files from the 'client' directory
app.use(express.static(path.join(__dirname, '..', 'client')));

// Handle client connections
io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    // 1. Add user and broadcast updated list
    const user = userManagement.addUser(socket.id);
    io.emit('update-users', userManagement.getUsers());

    // 2. Send the entire current drawing history to the new user
    socket.emit('initial-state', drawingState.getHistory());

    // 3. Handle live drawing events
    socket.on('draw-live', (data) => {
        socket.broadcast.emit('draw-live', { ...data, userId: socket.id });
    });

    // 4. Handle the end of a stroke
    socket.on('draw-end', (stroke) => {
        drawingState.addStroke(stroke);
    });

    // 5. Handle Global Undo
    socket.on('undo', () => {
        const success = drawingState.undo();
        if (success) {
            io.emit('redraw-all', drawingState.getHistory());
        }
    });

    // 6. Handle Global Redo
    socket.on('redo', () => {
        const success = drawingState.redo();
        if (success) {
            io.emit('redraw-all', drawingState.getHistory());
        }
    });


    socket.on('clear-screen', () => {
        drawingState.clearAll();
        io.emit('redraw-all', drawingState.getHistory());
    });

    // 7. Handle user cursor movement
    socket.on('mouse-move', (data) => {
        socket.broadcast.emit('user-cursor', {
            ...data,
            id: socket.id,
            name: user.name
        });
    });

    // 8. Handle disconnection
    socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.id}`);
        userManagement.removeUser(socket.id);
        io.emit('update-users', userManagement.getUsers());
        io.emit('user-left', socket.id);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
});