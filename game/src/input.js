// Starlight Survey — keyboard and mouse.
// One job: turn raw key and pointer events into one small input state the
// ship, the scanner and the menus all read from.

export function createInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    scanHeld: false,
    scanPressed: false,
    mouseX: 0,
    mouseY: 0,
    mouseClicked: false,
    clickedWorldX: null,
    clickedWorldY: null,
    anyKey: false,
  };
}

const KEYMAP = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  KeyE: 'scanHeld',
};

export function bindInput(input, canvas, onKey) {
  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (action) {
      if (action === 'scanHeld' && !event.repeat) input.scanPressed = true;
      input[action] = true;
      event.preventDefault();
    }
    input.anyKey = true;
    if (onKey) onKey(event.code, event.repeat);
  });

  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (action) input[action] = false;
  });

  window.addEventListener('blur', () => {
    input.up = false;
    input.down = false;
    input.left = false;
    input.right = false;
    input.scanHeld = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
    input.mouseClicked = true;
  });
}

export function endFrameInput(input) {
  input.scanPressed = false;
  input.mouseClicked = false;
  input.anyKey = false;
}
