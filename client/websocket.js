export default class Socket {
  constructor() {
    this.socket = io();
    this.listeners = new Map();
  }

  /**
   * Emits an event to the server.
   * @param {string} eventName - The name of the event.
   * @param {*} data - The data to send.
   */
  emit(eventName, data) {
    this.socket.emit(eventName, data);
  }

  /**
   * Registers a listener for a server event.
   * @param {string} eventName - The name of the event.
   * @param {Function} callback - The function to call when the event fires.
   */
  on(eventName, callback) {
    this.socket.on(eventName, callback);
  }

  /**
   * Gets the client's socket ID.
   * @returns {string}
   */
  getId() {
    return this.socket.id;
  }
}