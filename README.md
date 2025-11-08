# 🎨 Real-Time Collaborative Canvas

This project is a multi-user, real-time drawing application built from scratch with Node.js, Express, Socket.io, and vanilla JavaScript (ES Modules) on an HTML5 Canvas.

It features live-streamed drawing, real-time cursor tracking, and a server-authoritative **global undo/redo** system.

## ✨ Features

* **Real-time Drawing:** See other users' strokes as they are being drawn.
* **Drawing Tools:** Brush and Eraser.
* **Tool Properties:** Adjustable color and stroke width.
* **Custom Cursors:** A custom-sized cursor for the eraser and a high-visibility black crosshair for the brush.
* **User Indicators:** See other users' cursors and names moving in real-time.
* **Online User List:** A persistent list shows all connected users.
* **Global Undo/Redo:** Any user can undo or redo the *last action* on the canvas, ensuring a consistent state for everyone.
* **Clear Screen:** A "Clear" button to wipe the canvas for all users (with confirmation).

## 🚀 Setup & Running

1.  **Clone or Download:**
    Get the project files onto your computer.

2.  **Install Dependencies:**
    Open a terminal in the project's main folder and run:
    ```sh
    npm install
    ```

3.  **Start the Server:**
    Once installation is complete, start the server with:
    ```sh
    npm start
    ```

4.  **View the App:**
    Open your web browser and go to `http://localhost:3000`.

You can use the combined command `npm install && npm start` if you're running it for the first time.

## 👥 How to Test with Multiple Users

### On Your Own Computer

This is the easiest way to test.
1.  Open `http://localhost:3000` in your main browser window.
2.  Open a **New Incognito Window** or **Private Window**.
3.  Go to `http://localhost:3000` in the new window.
You now have two separate users. You can draw in one and see the results (and the cursor) in the other.

### On Other Devices (Phone, Laptop)

1.  Make sure your server is running.
2.  Find your computer's **Local IP Address** (e.g., `192.168.1.10` or `10.4.20.123`).
3.  On your other device (which must be on the **same Wi-Fi/network**), open a browser.
4.  In the address bar, type `http://<YOUR_IP_ADDRESS>:3000`.

## ⚠️ Known Limitations

* **Scalability:** The current "nuke-and-redraw" strategy (used for undo, redo, clear, and new drawings) is simple and guarantees consistency. However, it will slow down if the `drawingHistory` array contains thousands of strokes, as the client must redraw everything on every update.
* **No Persistence:** The drawing history is stored in the server's memory. If the server restarts, the drawing is lost.
* **Single Room:** All users are connected to one single canvas. There is no system for separate rooms or sessions.
