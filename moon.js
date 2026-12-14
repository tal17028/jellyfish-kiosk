const MOON_ROUND_SECONDS = 20;
const MOON_WARNING_SECONDS = 0.65;
const MOON_LIVES = 3;
const MOON_HIT_SECONDS = 0.42;

function setupMoon(screen, onActivity) {
  const board = screen.querySelector("#moonBoard");
  const header = screen.querySelector(".moon-header");
  const canvas = screen.querySelector("#moonCanvas");
  const winBubbles = screen.querySelector("#moonWinBubbles");
  const ctx = canvas.getContext("2d");
  const time = screen.querySelector("#moonTime");
  const timerCanvas = time.querySelector("canvas");
  const timerContext = timerCanvas.getContext("2d");
  const lives = screen.querySelector("#moonLives");
  const lifeIcons = [...lives.querySelectorAll("img")];
  const status = screen.querySelector("#moonStatus");
  const ready = screen.querySelector("#moonReady");
  const startButton = screen.querySelector("#moonStart");
  const result = screen.querySelector("#moonResult");
  const title = screen.querySelector("#moonResultTitle");
  const detail = screen.querySelector("#moonResultText");
  const continueButton = screen.querySelector("#moonContinue");
  const replay = screen.querySelector("#moonReplay");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const particles = Array.from({ length: 100 }, () => ({
    x: Math.random(), y: Math.random(), size: 0.8 + Math.random() * 2,
  }));
  const jelly = { x: 0, y: 0 };
  let width = 0;
  let height = 0;
  let unit = 0;
  let hudHeight = 0;
  let frame = 0;
  let active = false;
  let playing = false;
  let pointer = null;
  let previousTime = null;
  let elapsed = 0;
  let nextSpawn = 0;
  let livesLeft = MOON_LIVES;
  let protectedUntil = 0;
  let hitAge = MOON_HIT_SECONDS;
  let hitDirection = 0;
  let edges = [];
  let turtles = [];

  function moveJelly(x, y) {
    const margin = unit * 1.25;
    jelly.x = Math.min(width - margin, Math.max(margin, x));
    jelly.y = Math.min(height - margin, Math.max(margin, y));
  }

  function drawJelly(ctx, { x, y }, unit) {
    ctx.save();
    ctx.translate(x, y);
    const reaction = reducedMotion.matches ? 0 : Math.max(0, 1 - hitAge / MOON_HIT_SECONDS);
    const wobble = Math.sin(hitAge * 27) * reaction;
    ctx.translate(hitDirection * unit * 0.5 * reaction, 0);
    ctx.rotate(hitDirection * (reaction * 0.16 + wobble * 0.22));
    const pulse = reducedMotion.matches ? 0 : Math.sin(elapsed * 5) * 0.07;
    ctx.scale(unit * 1.34 * (1 + pulse + reaction * 0.16), unit * 1.56 * (1 - pulse - reaction * 0.23));
    const damaged = elapsed < protectedUntil;
    ctx.lineCap = "round";
    ctx.strokeStyle = damaged ? "#ffc1dfcc" : "#e3dcffd0";
    ctx.lineWidth = 0.025;
    for (let index = -5; index <= 5; index++) {
      const x = index * 0.132;
      const drift = reducedMotion.matches ? 0 : 0.095 * Math.sin(elapsed * 4 + index * 0.47);
      ctx.beginPath();
      ctx.moveTo(x, 0.29 - x * x * 0.24);
      ctx.bezierCurveTo(x - 0.035, 0.42, x + drift, 0.53, x + drift * 0.7, 0.65 - Math.abs(x) * 0.25);
      ctx.stroke();
    }

    const bell = ctx.createRadialGradient(-0.3, -0.31, 0.02, 0, 0.02, 0.89);
    bell.addColorStop(0, "#f0fcfff5");
    bell.addColorStop(0.5, damaged ? "#f18ac9e8" : "#b6ccfff0");
    bell.addColorStop(1, damaged ? "#ae6dafa8" : "#8484efb3");
    ctx.fillStyle = bell;
    ctx.strokeStyle = damaged ? "#814568" : "#3d467e";
    ctx.lineWidth = 0.065;
    ctx.shadowColor = damaged ? "#f8a4d2" : "#adc8ff";
    ctx.shadowBlur = unit * 0.38;
    ctx.beginPath();
    ctx.moveTo(-0.86, 0.12);
    ctx.bezierCurveTo(-0.79, -0.72, 0.79, -0.72, 0.86, 0.12);
    ctx.bezierCurveTo(0.81, 0.43, -0.81, 0.43, -0.86, 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = damaged ? "#ffc4de" : "#dcf5ff";
    ctx.lineWidth = 0.024;
    ctx.stroke();

    ctx.strokeStyle = "#f4fcffd1";
    ctx.lineWidth = 0.03;
    ctx.beginPath();
    ctx.moveTo(-0.65, -0.13);
    ctx.quadraticCurveTo(-0.42, -0.39, -0.07, -0.39);
    ctx.stroke();
    ctx.strokeStyle = "#e0d9ff96";
    ctx.beginPath();
    ctx.moveTo(-0.71, 0.21);
    ctx.quadraticCurveTo(0, 0.41, 0.71, 0.21);
    ctx.stroke();

    for (const side of [-1, 1]) {
      ctx.fillStyle = "#eea2d3a3";
      ctx.beginPath();
      ctx.ellipse(side * 0.52, 0.17, 0.10, 0.041, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#252747";
      ctx.beginPath();
      ctx.ellipse(side * 0.36, 0.10, 0.073, 0.097, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(side * 0.36 - 0.022, 0.066, 0.022, 0, Math.PI * 2);
      ctx.fill();
      if (damaged) {
        ctx.strokeStyle = "#3c355b";
        ctx.lineWidth = 0.036;
        ctx.beginPath();
        ctx.moveTo(side * 0.43, -0.033);
        ctx.quadraticCurveTo(side * 0.36, -0.058, side * 0.29, -0.105);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = "#3c355b";
    ctx.lineWidth = 0.035;
    ctx.beginPath();
    ctx.moveTo(-0.062, 0.163);
    ctx.quadraticCurveTo(0, damaged ? 0.082 : 0.244, 0.062, 0.163);
    ctx.stroke();
    ctx.restore();
  }

  function drawTurtle(ctx, turtle, flap = 0) {
    ctx.save();
    ctx.translate(turtle.x, turtle.y);
    ctx.rotate(Math.atan2(turtle.vy, turtle.vx));
    ctx.scale(turtle.radius, turtle.radius);
    ctx.fillStyle = "#a0dfba";
    ctx.strokeStyle = "#163f47";
    ctx.lineWidth = 0.07;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(0.22, side * 0.65, 0.62, 0.21, side * (0.8 + flap), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-0.57, side * 0.44, 0.35, 0.16, side * -0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(0.94, 0, 0.36, 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#7fae72";
    ctx.beginPath();
    ctx.ellipse(-0.08, 0, 0.87, 0.64, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#d3e9a6";
    ctx.beginPath();
    ctx.ellipse(-0.08, 0, 0.6, 0.45, 0, 0, Math.PI * 2);
    ctx.moveTo(-0.7, 0);
    ctx.lineTo(0.52, 0);
    ctx.stroke();
    ctx.fillStyle = "#092d3c";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(1.06, side * 0.11, 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  const readyTurtles = ready.querySelector("#moonReadyTurtles").getContext("2d");
  const readyTurtleRight = ready.querySelector("#moonReadyTurtleRight")?.getContext("2d");
  const readyJelly = ready.querySelector("#moonReadyJelly").getContext("2d");
  drawTurtle(readyTurtles, { x: 89, y: 81, vx: 1, vy: -0.25, radius: 62 });
  if (readyTurtleRight) drawTurtle(readyTurtleRight, { x: 103, y: 81, vx: -1, vy: -0.25, radius: 62 });
  drawJelly(readyJelly, { x: 160, y: 94 }, 74);

  function render() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#bbddff9c";
    for (const particle of particles) ctx.fillRect(particle.x * width, particle.y * height, particle.size, particle.size);
    for (const turtle of turtles) {
      if (turtle.warning <= 0) {
        const flap = reducedMotion.matches ? 0 : 0.23 * Math.sin(elapsed * 9 + turtle.phase);
        drawTurtle(ctx, turtle, flap);
        continue;
      }
      const margin = unit * 0.77;
      const x = Math.max(margin, Math.min(width - margin, turtle.x));
      const y = Math.min(height - margin, Math.max(hudHeight + margin, turtle.y));
      ctx.fillStyle = "#ff876f";
      ctx.font = `bold ${Math.round(unit * 1.15)}px system-ui`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("!", x, y);
    }
    drawJelly(ctx, jelly, unit);
  }

  function resize() {
    if (!active || !board.clientWidth || !board.clientHeight) return;
    const nextWidth = board.clientWidth;
    const nextHeight = board.clientHeight;
    const scaleX = width ? nextWidth / width : 1;
    const scaleY = height ? nextHeight / height : 1;
    width = nextWidth;
    height = nextHeight;
    hudHeight = header.offsetHeight;
    unit = Math.max(18, Math.min(46, Math.min(width, height) * 0.069));
    const pixels = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * pixels);
    canvas.height = Math.round(height * pixels);
    ctx.setTransform(pixels, 0, 0, pixels, 0, 0);
    moveJelly(jelly.x * scaleX, jelly.y * scaleY);
    for (const turtle of turtles) {
      turtle.x *= scaleX;
      turtle.y *= scaleY;
      turtle.vx *= scaleX;
      turtle.vy *= scaleY;
    }
    updateHud();
    render();
  }

  function spawnTurtle() {
    if (edges.length === 0) edges = [0, 1, 2, 3];
    const edge = edges.splice(Math.floor(Math.random() * edges.length), 1)[0];
    const offset = 0.09 + Math.random() * 0.82;
    const entryPoints = [[width * offset, 0], [width, height * offset], [width * offset, height], [0, height * offset]];
    const [x, y] = entryPoints[edge];
    const targetX = jelly.x * 0.72 + width * (0.05 + Math.random() * 0.18);
    const targetY = jelly.y * 0.72 + height * (0.05 + Math.random() * 0.18);
    const angle = Math.atan2(targetY - y, targetX - x);
    const speed = Math.min(width, height) * (0.42 + elapsed * 0.009 + Math.random() * 0.15);
    turtles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      phase: Math.random() * Math.PI * 2,
      radius: unit * (0.58 + Math.random() * 0.48),
      warning: MOON_WARNING_SECONDS,
    });
  }

  function stopDrag() {
    const id = pointer?.id;
    pointer = null;
    if (id !== undefined && board.hasPointerCapture(id)) board.releasePointerCapture(id);
  }

  function updateHud() {
    const secondsLeft = Math.max(0, MOON_ROUND_SECONDS - elapsed);
    const wholeSecondsLeft = Math.ceil(secondsLeft);
    const timerSize = Math.round(time.clientWidth * (window.devicePixelRatio || 1));
    if (timerSize && timerContext) {
      if (timerCanvas.width !== timerSize || timerCanvas.height !== timerSize) {
        timerCanvas.width = timerSize;
        timerCanvas.height = timerSize;
      }
      const center = timerSize / 2;
      const radius = center - 1;
      timerContext.clearRect(0, 0, timerSize, timerSize);
      if (secondsLeft > 0) {
        timerContext.fillStyle = "#75e5df";
        timerContext.beginPath();
        timerContext.moveTo(center, center);
        timerContext.arc(center, center, radius, -Math.PI / 2 - 2 * Math.PI * secondsLeft / MOON_ROUND_SECONDS, -Math.PI / 2);
        timerContext.closePath();
        timerContext.fill();
      }
      if (wholeSecondsLeft >= 1 && wholeSecondsLeft <= 3) {
        const popProgress = Math.min(1, (wholeSecondsLeft - secondsLeft) / 0.32);
        const pop = reducedMotion.matches ? 0 : Math.sin(Math.PI * popProgress);
        timerContext.font = `800 ${Math.round(timerSize * (0.49 + 0.13 * pop))}px system-ui`;
        timerContext.textAlign = "center";
        timerContext.textBaseline = "middle";
        timerContext.lineJoin = "round";
        timerContext.lineWidth = timerSize * 0.045;
        timerContext.strokeStyle = "#102747";
        timerContext.fillStyle = "#f4ffff";
        timerContext.strokeText(wholeSecondsLeft, center, center);
        timerContext.fillText(wholeSecondsLeft, center, center);
      }
    }
    const label = `${wholeSecondsLeft} ${wholeSecondsLeft === 1 ? "second" : "seconds"} remaining`;
    if (time.getAttribute("aria-label") !== label) time.setAttribute("aria-label", label);
    const livesLabel = `${livesLeft} ${livesLeft === 1 ? "life" : "lives"} remaining`;
    if (lives.getAttribute("aria-label") !== livesLabel) {
      lives.setAttribute("aria-label", livesLabel);
      lifeIcons.forEach((icon, index) => icon.classList.toggle("is-lost", index >= livesLeft));
    }
  }

  function finish(won) {
    playing = false;
    stopDrag();
    result.dataset.won = String(won);
    result.classList.toggle("game-victory", won);
    title.textContent = won ? "Mission complete!" : "A turtle caught you!";
    detail.textContent = won ? "Your moon jellyfish swam safely past the turtles." : "Watch for warnings at the edges and try again.";
    continueButton.hidden = !won;
    result.hidden = false;
    if (won) showWinBubbles(winBubbles);
    (won ? continueButton : replay).focus({ preventScroll: true });
    onActivity();
  }

  function updateTurtles(dt) {
    turtles = turtles.filter((turtle) => {
      turtle.warning -= dt;
      if (turtle.warning > 0) return true;
      turtle.x += turtle.vx * dt;
      turtle.y += turtle.vy * dt;
      const tolerance = turtle.radius * 0.82 + unit * 0.4;
      if (elapsed >= protectedUntil && Math.hypot(turtle.x - jelly.x, turtle.y - jelly.y) < tolerance) {
        livesLeft -= 1;
        protectedUntil = elapsed + 1.25;
        hitAge = 0;
        hitDirection = Math.sign(turtle.vx) || 1;
        status.textContent = livesLeft ? `A turtle caught you! ${livesLeft} lives left.` : "Your moon jelly ran out of lives.";
        return false;
      }
      const margin = turtle.radius * 2;
      return turtle.x >= -margin && turtle.x <= width + margin && turtle.y >= -margin && turtle.y <= height + margin;
    });
  }

  function tick(timestamp) {
    const dt = previousTime === null ? 0 : Math.min((timestamp - previousTime) / 1000, 0.04);
    previousTime = timestamp;
    hitAge = Math.min(MOON_HIT_SECONDS, hitAge + dt);
    if (livesLeft === 0) {
      render();
      if (hitAge >= MOON_HIT_SECONDS) finish(false);
      else frame = requestAnimationFrame(tick);
      return;
    }
    elapsed = Math.min(MOON_ROUND_SECONDS, elapsed + dt);
    if (elapsed >= nextSpawn) {
      spawnTurtle();
      nextSpawn = elapsed + Math.max(0.37, 1.16 - elapsed * 0.032);
    }
    updateTurtles(dt);
    updateHud();
    render();
    if (livesLeft === 0 && reducedMotion.matches) finish(false);
    else if (livesLeft === 0) frame = requestAnimationFrame(tick);
    else if (elapsed >= MOON_ROUND_SECONDS) finish(true);
    else frame = requestAnimationFrame(tick);
  }

  function resetRound() {
    winBubbles.replaceChildren();
    stopDrag();
    turtles = [];
    edges = [];
    elapsed = 0;
    nextSpawn = 0.9;
    livesLeft = MOON_LIVES;
    protectedUntil = 0;
    hitAge = MOON_HIT_SECONDS;
    previousTime = null;
    status.textContent = "";
    result.hidden = true;
    moveJelly(width / 2, height / 2);
    updateHud();
    render();
  }

  function start() {
    if (!active || playing) return;
    resetRound();
    ready.hidden = true;
    playing = true;
    board.focus({ preventScroll: true });
    showRoundStartRipple(board);
    frame = requestAnimationFrame(tick);
  }

  board.addEventListener("pointerdown", (event) => {
    if (!playing || !event.isPrimary || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    board.setPointerCapture(pointer.id);
  });
  board.addEventListener("pointermove", (event) => {
    if (event.pointerId !== pointer?.id) return;
    moveJelly(jelly.x + event.clientX - pointer.x, jelly.y + event.clientY - pointer.y);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    onActivity();
  });
  board.addEventListener("lostpointercapture", (event) => {
    if (event.pointerId === pointer?.id) pointer = null;
  });
  startButton.addEventListener("click", start);
  replay.addEventListener("click", start);
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(board);
  sizeObserver.observe(header);

  return {
    enter() {
      active = true;
      resize();
      resetRound();
      ready.hidden = false;
      startButton.focus({ preventScroll: true });
    },
    leave() {
      active = false;
      playing = false;
      cancelAnimationFrame(frame);
      stopDrag();
      turtles = [];
      winBubbles.replaceChildren();
    },
  };
}
