// Manages the list of connected users
class UserManagement {
  constructor() {
    this.users = new Map();
    // Pre-defined pool of colors for users
    this.colors = [
      '#FF5733', '#33FF57', '#3357FF', '#FF33A1', '#33FFA1',
      '#A133FF', '#FFB533', '#33FFB5', '#B533FF', '#FF3333'
    ];
  }

  /**
   * Adds a new user.
   * @param {string} id - The socket.id of the user.
   * @returns {object} - The new user object.
   */
  addUser(id) {
    const user = {
      id: id,
      name: `User ${Math.floor(Math.random() * 1000)}`,
      color: this.colors[this.users.size % this.colors.length]
    };
    this.users.set(id, user);
    return user;
  }

  /**
   * Removes a user by their ID.
   * @param {string} id - The socket.id of the user.
   */
  removeUser(id) {
    this.users.delete(id);
  }

  /**
   * Gets a user by their ID.
   * @param {string} id - The socket.id of the user.
   * @returns {object | undefined}
   */
  getUser(id) {
    return this.users.get(id);
  }

  /**
   * Gets a list of all current users.
   * @returns {Array<object>}
   */
  getUsers() {
    return Array.from(this.users.values());
  }
}

module.exports = UserManagement;