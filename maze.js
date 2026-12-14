const SCIENTIST_MAZES = [
  [
    "#####################",
    "#S      #       #   #",
    "####### # # ### ### #",
    "#     # # #   #     #",
    "### # # ##### ##### #",
    "#   # # #     #   # #",
    "# ##### # ##### ### #",
    "#     # #   #   #   #",
    "# ### # ### # ### ###",
    "#   #   #   # #   # #",
    "### ##### ### # ### #",
    "#   #   # #   # #   #",
    "# ### # # # # # ### #",
    "#     #   # #      E#",
    "#####################",
  ],
  [
    "#####################",
    "#S#             #   #",
    "# ####### # ### ### #",
    "#       # # #     # #",
    "####### # # ##### # #",
    "#   #   # #   #   # #",
    "# ### ### ### ### # #",
    "# #   #     #   #   #",
    "# # ########### ### #",
    "# #       #     #   #",
    "# ####### # ##### ###",
    "#   #   # #     #   #",
    "# ### # # ##### ### #",
    "#     #         #  E#",
    "#####################",
  ],
  [
    "#####################",
    "#     #   #     #  S#",
    "### ### # # ### # ###",
    "#   #   #     # # # #",
    "# ### ######### # # #",
    "#     #   #     # # #",
    "# ####### # ### # # #",
    "# #     # # #   #   #",
    "# ### # # # ####### #",
    "#     # # # #       #",
    "####### # # # #######",
    "#     # # # # #     #",
    "# # ### # # # # ### #",
    "#E#       #     #   #",
    "#####################",
  ],
  [
    "#####################",
    "#             #    E#",
    "# ##### ##### # ### #",
    "# #     #   # #   # #",
    "### ####### # # # # #",
    "#   # #     # # # # #",
    "# ### # # ### # # ###",
    "#   #   # #   # #   #",
    "# # ##### # ####### #",
    "# # #     # #   #   #",
    "# # # # ### # # # ###",
    "# # # # #   # # #   #",
    "### # ### ### # ### #",
    "#S  #         #     #",
    "#####################",
  ],
  [
    "#####################",
    "#E#     #           #",
    "# # ### # ######### #",
    "#     # # #       # #",
    "# ##### # ### ### # #",
    "# # #   #     #   # #",
    "# # # ####### ##### #",
    "# # #     #   #     #",
    "# # ### # # ### #####",
    "#   #   # # # #     #",
    "### # ### # # ##### #",
    "# # # #   # #   #   #",
    "# # # ##### # # # ###",
    "#   #         # #  S#",
    "#####################",
  ],
  [
    "#####################",
    "#       #           #",
    "### ### # ###########",
    "#   #   #           #",
    "# ### ### ######### #",
    "# # # #     #     # #",
    "# # # ####### ### # #",
    "#S# #     #   #   #E#",
    "### ##### # ### ### #",
    "# #       #   # #   #",
    "# # ######### # ### #",
    "#   #         # #   #",
    "# ####### ##### # # #",
    "#         #       # #",
    "#####################",
  ],
];

const MAZE_WALL_WIDTH = 0.32;
const MAZE_STRIDE = 1 + MAZE_WALL_WIDTH;
const MAZE_LIGHT_RADIUS = 1.85;
const MAZE_JELLY_RADIUS = 0.38;

// Odd rows and columns are full-width corridors. Even ones hold thin walls or doorways.
function mazeTileEdge(index) {
  return Math.floor(index / 2) * MAZE_STRIDE + (index % 2) * MAZE_WALL_WIDTH;
}

function mazeTileIndex(position) {
  const stride = Math.floor(position / MAZE_STRIDE);
  return stride * 2 + Number(position - stride * MAZE_STRIDE >= MAZE_WALL_WIDTH);
}

function mazeMarker(layout, marker) {
  const row = layout.findIndex((line) => line.includes(marker));
  const column = layout[row].indexOf(marker);
  return { x: mazeTileEdge(column) + 0.5, y: mazeTileEdge(row) + 0.5 };
}

function setupMaze(screen, onActivity) {
  const board = screen.querySelector("#mazeBoard");
  const canvas = screen.querySelector("#mazeCanvas");
  const beacon = screen.querySelector("#mazeBeacon");
  const bloomHint = screen.querySelector("#mazeBloomHint");
  const prompt = screen.querySelector("#mazePrompt");
  const ready = screen.querySelector("#mazeReady");
  const startButton = screen.querySelector("#mazeStart");
  const winBubbles = screen.querySelector("#mazeWinBubbles");
  const play = screen.querySelector("#mazePlay");
  const continueButton = screen.querySelector("#mazeContinue");
  const status = screen.querySelector("#mazeStatus");
  const context = canvas.getContext("2d");
  const sprite = new Image();
  const columns = SCIENTIST_MAZES[0][0].length;
  const rows = SCIENTIST_MAZES[0].length;
  const mazeWidth = mazeTileEdge(columns);
  const mazeHeight = mazeTileEdge(rows);
  const jelly = { x: 0, y: 0 };
  const darkness = "#020712";
  let layoutIndex = -1;
  let layout;
  let bloom;
  let active = false;
  let playing = false;
  let completed = false;
  let pointer = null;
  let cellX = 0;
  let cellY = 0;
  let left = 0;
  let top = 0;
  let pixelRatio = 1;
  let bloomHintTimer = null;

  function pickMaze() {
    const count = SCIENTIST_MAZES.length;
    if (layoutIndex === -1) {
      layoutIndex = Math.floor(Math.random() * count);
    } else {
      const offset = 1 + Math.floor(Math.random() * (count - 1));
      layoutIndex = (layoutIndex + offset) % count;
    }
    layout = SCIENTIST_MAZES[layoutIndex];
    bloom = mazeMarker(layout, "E");
    Object.assign(jelly, mazeMarker(layout, "S"));
    completed = false;
  }

  function render() {
    if (!active || !cellY) return;
    const bloomDistance = Math.hypot(jelly.x - bloom.x, jelly.y - bloom.y);
    updateBloomHint(bloomDistance);
    beacon.hidden = completed || bloomDistance >= 2;
    if (!beacon.hidden) {
      const visibility = Math.min(1, (2 - bloomDistance) / 1.2);
      beacon.style.opacity = visibility * visibility * (3 - 2 * visibility);
      beacon.style.left = `${left + bloom.x * cellX}px`;
      beacon.style.top = `${top + bloom.y * cellY}px`;
      beacon.style.width = `${cellY * 1.5}px`;
    }
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = darkness;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(cellX * pixelRatio, 0, 0, cellY * pixelRatio, left * pixelRatio, top * pixelRatio);

    context.save();
    context.beginPath();
    context.arc(jelly.x, jelly.y, MAZE_LIGHT_RADIUS, 0, Math.PI * 2);
    context.clip();
    const firstRow = Math.max(0, mazeTileIndex(jelly.y - MAZE_LIGHT_RADIUS));
    const lastRow = Math.min(rows - 1, mazeTileIndex(jelly.y + MAZE_LIGHT_RADIUS));
    const firstColumn = Math.max(0, mazeTileIndex(jelly.x - MAZE_LIGHT_RADIUS));
    const lastColumn = Math.min(columns - 1, mazeTileIndex(jelly.x + MAZE_LIGHT_RADIUS));
    for (let row = firstRow; row <= lastRow; row++) {
      const y = mazeTileEdge(row);
      const height = mazeTileEdge(row + 1) - y;
      for (let column = firstColumn; column <= lastColumn; column++) {
        const x = mazeTileEdge(column);
        const width = mazeTileEdge(column + 1) - x;
        const wall = layout[row][column] === "#";
        context.fillStyle = wall ? "#315674" : "#111f37";
        context.fillRect(x, y, width, height);
        if (wall) {
          context.strokeStyle = "#50768b";
          context.lineWidth = 0.025;
          context.strokeRect(x + 0.025, y + 0.025, width - 0.05, height - 0.05);
        }
      }
    }
    const falloff = context.createRadialGradient(jelly.x, jelly.y, 0, jelly.x, jelly.y, MAZE_LIGHT_RADIUS);
    falloff.addColorStop(0, "#8ef5ff38");
    falloff.addColorStop(0.34, "#4cc9ff15");
    falloff.addColorStop(0.68, "#02071245");
    falloff.addColorStop(1, darkness);
    context.fillStyle = falloff;
    context.fillRect(jelly.x - MAZE_LIGHT_RADIUS, jelly.y - MAZE_LIGHT_RADIUS,
      2 * MAZE_LIGHT_RADIUS, 2 * MAZE_LIGHT_RADIUS);
    context.restore();

    if (sprite.complete && sprite.naturalWidth) {
      context.save();
      context.shadowColor = "#9df9ff";
      context.shadowBlur = cellY * pixelRatio * 0.3;
      const spriteHeight = 1.06;
      const spriteWidth = spriteHeight * cellY / cellX;
      context.drawImage(sprite, jelly.x - spriteWidth / 2, jelly.y - spriteHeight / 2, spriteWidth, spriteHeight);
      context.restore();
    }
  }

  function resize() {
    if (!active || !board.clientWidth || !board.clientHeight) return;
    const width = board.clientWidth;
    const height = board.clientHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    cellY = Math.min(width / mazeWidth, height / mazeHeight);
    cellX = Math.min(width / mazeWidth, cellY * 1.2);
    left = (width - mazeWidth * cellX) / 2;
    top = (height - mazeHeight * cellY) / 2;
    render();
  }

  function canSwimTo(x, y) {
    const r = MAZE_JELLY_RADIUS;
    const firstColumn = mazeTileIndex(x - r);
    const lastColumn = mazeTileIndex(x + r);
    const lastRow = mazeTileIndex(y + r);
    for (let row = mazeTileIndex(y - r); row <= lastRow; row++) {
      for (let column = firstColumn; column <= lastColumn; column++) {
        const tile = layout[row]?.[column];
        if (tile === undefined || tile === "#") return false;
      }
    }
    return true;
  }

  function stopDrag() {
    const captured = pointer;
    pointer = null;
    if (captured && board.hasPointerCapture(captured.id)) board.releasePointerCapture(captured.id);
  }

  function clearBloomHint() {
    clearTimeout(bloomHintTimer);
    bloomHintTimer = null;
    bloomHint.hidden = true;
  }

  function updateBloomHint(distance) {
    const steps = Math.ceil(distance / (MAZE_WALL_WIDTH / 2));
    let blocked = false;
    if (playing && distance < 1.8) {
      for (let step = 1; step < steps; step++) {
        const x = jelly.x + (bloom.x - jelly.x) * step / steps;
        const y = jelly.y + (bloom.y - jelly.y) * step / steps;
        if (layout[mazeTileIndex(y)]?.[mazeTileIndex(x)] === "#") {
          blocked = true;
          break;
        }
      }
    }
    if (!blocked) {
      clearBloomHint();
    } else if (bloomHint.hidden && bloomHintTimer === null) {
      bloomHintTimer = setTimeout(() => {
        bloomHintTimer = null;
        bloomHint.hidden = false;
      }, 3000);
    }
  }

  function win() {
    playing = false;
    completed = true;
    stopDrag();
    status.textContent = "You found the jellyfish bloom.";
    prompt.hidden = false;
    showWinBubbles(winBubbles);
    continueButton.focus({ preventScroll: true });
    onActivity();
  }

  function swim(dx, dy) {
    // Subdivide fast swipes so the jellyfish cannot skip through a wall.
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 0.14));
    const stepX = dx / steps;
    const stepY = dy / steps;
    for (let i = 0; i < steps; i++) {
      if (canSwimTo(jelly.x + stepX, jelly.y)) jelly.x += stepX;
      if (canSwimTo(jelly.x, jelly.y + stepY)) jelly.y += stepY;
      if (Math.hypot(jelly.x - bloom.x, jelly.y - bloom.y) < 0.36) {
        win();
        break;
      }
    }
    render();
  }

  function startRound() {
    winBubbles.replaceChildren();
    if (completed) pickMaze();
    status.textContent = "";
    playing = true;
    ready.hidden = true;
    prompt.hidden = true;
    board.focus({ preventScroll: true });
    render();
    showRoundStartRipple(board, {
      x: left + jelly.x * cellX,
      y: top + jelly.y * cellY,
      size: cellY * 1.6,
    });
  }

  play.addEventListener("click", startRound);
  startButton.addEventListener("click", startRound);

  board.addEventListener("pointerdown", (event) => {
    if (!playing || !event.isPrimary || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    board.setPointerCapture(pointer.id);
  });
  board.addEventListener("pointermove", (event) => {
    if (!playing || event.pointerId !== pointer?.id || !cellY) return;
    const dx = (event.clientX - pointer.x) / cellX;
    const dy = (event.clientY - pointer.y) / cellY;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    swim(dx, dy);
    onActivity();
  });
  board.addEventListener("lostpointercapture", (event) => {
    if (event.pointerId === pointer?.id) pointer = null;
  });

  sprite.addEventListener("load", render);
  sprite.src = "assets/cartoon-jellyfish.png";
  new ResizeObserver(resize).observe(board);

  return {
    enter() {
      active = true;
      pickMaze();
      resize();
      status.textContent = "";
      prompt.hidden = true;
      ready.hidden = false;
      startButton.focus({ preventScroll: true });
    },
    leave() {
      active = false;
      playing = false;
      clearBloomHint();
      stopDrag();
      winBubbles.replaceChildren();
    },
  };
}
