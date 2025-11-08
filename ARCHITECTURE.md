Here’s your `ARCHITECTURE.md` properly formatted in clean, professional **Markdown syntax**:

---

````markdown
# 🎨 Collaborative Canvas Architecture

This document outlines the architecture for the real-time collaborative drawing application.

---

## 1. Core Philosophy: Server as Single Source of Truth

The server is the **single source of truth** for the canvas state.  
The **state** is defined as an ordered array of **completed stroke objects**.

- **Clients are "Dumb" Renderers:**  
  Clients send user *intent* (mouse movements, clicks) to the server. They render the canvas *only* based on what the server tells them.

- **Live Preview:**  
  To meet the “see as they draw” requirement, clients send `'draw-live'` events that the server broadcasts for *visual preview only*.  
  These events do **not** modify the permanent state.

- **Permanent State:**  
  When a user finishes a stroke (`mouseup`), they send a `'draw-end'` event.  
  The server adds this stroke to its permanent `drawingHistory` and broadcasts the **entire new history** to all clients via `'redraw-all'`.

This model guarantees that all clients are always in sync with the server’s “true” state.

---

## 2. Data Flow Diagram (Drawing & Undo)

The following sequence diagram shows the flow for a **finished stroke** and a **global undo**:

```mermaid
sequenceDiagram
    participant Client A
    participant Server
    participant Client B

    Note over Client A, Client B: Both clients are drawing live...
    Client A->>+Server: 'draw-live' (move)
    Server-->>-Client B: 'draw-live' (move)
    Client B->>+Server: 'draw-live' (move)
    Server-->>-Client A: 'draw-live' (move)

    Note over Client A, Server: Client A finishes a stroke
    Client A->>+Server: 'draw-end' (Full Stroke Object)
    Server->>Server: addStroke(stroke)
    Server-->>-Client A: 'redraw-all' (Full History)
    Server-->>-Client B: 'redraw-all' (Full History)
    Client A->>Client A: canvas.redrawAll()
    Client B->>Client B: canvas.redrawAll()

    Note over Client B, Server: Client B clicks "Undo"
    Client B->>+Server: 'undo'
    Server->>Server: drawingHistory.pop()
    Server-->>-Client A: 'redraw-all' (Shorter History)
    Server-->>-Client B: 'redraw-all' (Shorter History)
    Client A->>Client A: canvas.redrawAll()
    Client B->>Client B: canvas.redrawAll()
````

---

## 3. WebSocket Protocol

| **Event Name**  | **Direction**        | **Payload** | **Description**                                               |
| --------------- | -------------------- | ----------- | ------------------------------------------------------------- |
| `initial-state` | Server → Client      | Array       | Sends the complete `drawingHistory` to a new client.          |
| `update-users`  | Server → All Clients | Array       | Sends the new list of connected users.                        |
| `draw-live`     | Client → Server      | Object      | A single point/event in a live stroke (start, draw, end).     |
| `draw-live`     | Server → Clients     | Object      | Broadcasts the live drawing event to other clients.           |
| `draw-end`      | Client → Server      | Object      | The entire completed stroke object (all points, color, etc.). |
| `redraw-all`    | Server → All Clients | Array       | The new, complete `drawingHistory`. Core of sync.             |
| `undo`          | Client → Server      | *(none)*    | User request to undo the last global stroke.                  |
| `redo`          | Client → Server      | *(none)*    | User request to redo the last undone global stroke.           |
| `clear-screen`  | Client → Server      | *(none)*    | User request to clear the entire canvas.                      |
| `mouse-move`    | Client → Server      | Object      | User’s current `{x, y}` coordinates.                          |
| `user-cursor`   | Server → Clients     | Object      | Broadcasts a user’s cursor position.                          |
| `user-left`     | Server → All Clients | String      | The `socket.id` of a user who disconnected.                   |

---

## 4. Undo/Redo Strategy (Global)

This project implements a **Global Undo/Redo** system, managed entirely by the **server**.

### Data Structures

* `drawingHistory`: Array of all completed strokes.
* `redoStack`: Array of strokes that have been undone.

### Operations

#### **Undo**

1. The server `pop()`s the last stroke from `drawingHistory`.
2. It `push()`es that stroke onto `redoStack`.
3. It emits `'redraw-all'` to all clients with the updated history.

#### **Redo**

1. The server `pop()`s the last stroke from `redoStack`.
2. It `push()`es that stroke back onto `drawingHistory`.
3. It emits `'redraw-all'` to all clients.

#### **On Draw-End**

1. A new stroke is `push()`ed onto `drawingHistory`.
2. The `redoStack` is cleared (since a new action breaks the redo chain).
3. The server emits `'redraw-all'` to all clients.

This **“Nuke-and-Redraw”** approach guarantees 100% canvas consistency across clients by always redrawing from the single source of truth.

---

## 5. Performance Decisions

* **Live vs. Permanent Drawing:**
  `'draw-live'` is a lightweight, real-time stream for visual feedback.
  `'draw-end'` updates the permanent state.
  This separation keeps drawing smooth while ensuring robust synchronization.

* **State Consistency Trade-off:**
  The server sends the **entire history (`redraw-all`)** after every update.
  Though less efficient than sending incremental updates, it guarantees zero desync across clients — a far more critical requirement than raw speed.

---

## 6. Conflict Resolution (Simultaneous Drawing)

### The Conflict

When two users draw simultaneously, their `beginPath()` and `lineTo()` calls can interleave — causing cross-user strokes where the path continues from another user’s cursor.

### The Resolution

We use **Atomic Drawing** in `canvas.js`:

* Both local (`onMouseMove`) and remote (`drawRemote`) functions are atomic.
* For every single movement tick:

  * Execute a full drawing cycle:

    ```js
    beginPath();
    moveTo(lastPoint);
    lineTo(newPoint);
    stroke();
    ```
* No drawing path is left open between events.
  This makes it impossible for another user’s path to interfere, **completely solving the conflict**.


