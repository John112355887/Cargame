class InputManager {
  constructor() {
    this.keys = {};
    this.mouseDX = 0;
    this.mouseDY = 0;

    window.addEventListener("keydown", (e) => {
      this.keys[e.key.toLowerCase()] = true;
    });

    window.addEventListener("keyup", (e) => {
      this.keys[e.key.toLowerCase()] = false;
    });

    window.addEventListener("mousemove", (e) => {
      this.mouseDX += e.movementX || 0;
      this.mouseDY += e.movementY || 0;
    });
  }

  isDown(key) {
    return !!this.keys[key.toLowerCase()];
  }

  consumeMouseDelta() {
    const dx = this.mouseDX;
    const dy = this.mouseDY;
    this.mouseDX = 0;
    this.mouseDY = 0;
    return { dx, dy };
  }

  clear() {
    this.keys = {};
    this.mouseDX = 0;
    this.mouseDY = 0;
  }
}

window.InputManager = InputManager;