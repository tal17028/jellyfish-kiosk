const EXPLORER_GOAL = 10;
const EXPLORER_SWIM_DEPTH = 0.43;
const EXPLORER_FADE_DISTANCE = 0.18;
const EXPLORER_PLANKTON_FADE_START = 0.34;
const EXPLORER_PLANKTON_SLOW_DEPTH = 0.58;
const EXPLORER_PLANKTON_CATCH_SPEED = 0.8;
const EXPLORER_START_SPEED = 0.24;
const EXPLORER_TOP_SPEED = 0.52;
const EXPLORER_START_SPAWN_INTERVAL = 0.72;
const EXPLORER_MIN_SPAWN_INTERVAL = 0.36;
const EXPLORER_RAMP_SECONDS = 18;

function setupExplorer(screen, resetIdleTimer) {
  const board = screen.querySelector("#explorerBoard");
  const canvas = screen.querySelector("#explorerTentacles");
  const context = canvas.getContext("2d");
  const bell = screen.querySelector(".explorer-bell");
  const reaction = screen.querySelector("#explorerReaction");
  const dragHint = screen.querySelector("#explorerDragHint");
  const tipHint = screen.querySelector("#explorerTipHint");
  const itemsLayer = screen.querySelector("#explorerItems");
  const pointsLayer = screen.querySelector("#explorerPoints");
  const winBubbles = screen.querySelector("#explorerWinBubbles");
  const progressBar = screen.querySelector("#explorerProgress");
  const progressCount = progressBar.querySelector(".explorer-progress-count");
  const feedback = screen.querySelector("#explorerFeedback");
  const prompt = screen.querySelector("#explorerPrompt");
  const playButton = screen.querySelector("#explorerPlay");
  const winCard = screen.querySelector("#explorerWin");
  const continueButton = screen.querySelector("#explorerContinue");
  const replayButton = screen.querySelector("#explorerWinReplay");
  progressBar.setAttribute("aria-valuemax", EXPLORER_GOAL);
  board.style.setProperty("--swim-area", `${EXPLORER_SWIM_DEPTH * 100}%`);

  let items = [];
  let width = 0;
  let height = 0;
  let bellWidth = 0;
  let bellHeight = 0;
  let jellyX = 0;
  let jellyY = 0;
  let tentacleX = 0;
  let tentacleY = 0;
  let score = 0;
  let frame = 0;
  let playing = false;
  let draggingPointer = null;
  let previousTime = 0;
  let roundTime = 0;
  let lastFoodCatch = 0;
  let untilSpawn = 0;
  let spawnCount = 0;
  let lastColumn = -1;
  let sameColumnCount = 0;
  let reactionTimer;

  function moveJellyfish(x, y) {
    const halfWidth = bellWidth / 2;
    const halfHeight = bellHeight / 2;
    jellyX = Math.max(halfWidth, Math.min(width - halfWidth, x));
    jellyY = Math.max(halfHeight, Math.min(height * EXPLORER_SWIM_DEPTH - halfHeight, y));
    bell.style.left = `${jellyX}px`;
    bell.style.top = `${jellyY}px`;
    const speechOffset = (bellWidth * 0.43 + 28) * (jellyX < width / 2 ? 1 : -1);
    reaction.style.left = `${jellyX + speechOffset}px`;
    reaction.style.top = `${jellyY}px`;
  }

  function drawTentacles(showTips = false) {
    context.clearRect(0, 0, width, height);
    context.lineCap = "round";
    const spacing = bellWidth * 0.105;
    const bellEdgeY = jellyY + bellHeight * 0.36;
    const rootY = bellEdgeY - bellHeight * 0.1;
    const tipY = Math.max(bellEdgeY + height * 0.11, tentacleY + bellHeight * 0.43 + height * 0.18);
    const bendY = rootY + (tipY - rootY) * 0.55;
    const joinEndY = bellEdgeY + bellHeight * 0.08;
    const lightArm = context.createLinearGradient(0, rootY, 0, joinEndY);
    lightArm.addColorStop(0, "#ffc25200");
    lightArm.addColorStop(1, "#ffc252");
    const darkArm = context.createLinearGradient(0, rootY, 0, joinEndY);
    darkArm.addColorStop(0, "#ff932900");
    darkArm.addColorStop(1, "#ff9329");
    const tips = [];

    for (let arm = 0; arm < 4; arm += 1) {
      const offset = (arm - 1.5) * spacing;
      const root = jellyX + offset;
      const tip = tentacleX + offset * 1.2;
      const end = tipY - Math.abs(arm - 1.5) * spacing * 0.43;
      context.beginPath();
      context.moveTo(root, rootY);
      context.bezierCurveTo(root, bendY, tip, bendY, tip, end);
      context.lineWidth = spacing * 0.74;
      context.strokeStyle = arm % 2 ? darkArm : lightArm;
      context.stroke();
      tips.push({ x: tip, y: end, radius: context.lineWidth / 2 });
      if (showTips) {
        context.beginPath();
        context.arc(tip, end, spacing * 0.42, 0, Math.PI * 2);
        context.fillStyle = "#fff5a6";
        context.shadowColor = "#ffe065";
        context.shadowBlur = 14;
        context.fill();
        context.shadowBlur = 0;
      }
    }
    return tips;
  }

  const resizeObserver = new ResizeObserver(() => {
    const relativeX = width ? jellyX / width : 0.5;
    const relativeY = height ? jellyY / height : 0.18;
    width = board.clientWidth;
    height = board.clientHeight;
    bellWidth = bell.offsetWidth;
    bellHeight = bell.offsetHeight;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    moveJellyfish(relativeX * width, relativeY * height);
    tentacleX = jellyX;
    tentacleY = jellyY;
    items.forEach(item => { item.radius = item.element.offsetWidth / 2; });
    drawTentacles();
  });
  resizeObserver.observe(board);

  function leave() {
    playing = false;
    dragHint.hidden = true;
    tipHint.hidden = true;
    if (draggingPointer !== null && board.hasPointerCapture(draggingPointer)) {
      board.releasePointerCapture(draggingPointer);
    }
    draggingPointer = null;
    cancelAnimationFrame(frame);
    clearTimeout(reactionTimer);
    delete bell.dataset.expression;
    reaction.hidden = true;
    itemsLayer.replaceChildren();
    pointsLayer.replaceChildren();
    winBubbles.replaceChildren();
    items = [];
  }

  function updateProgress() {
    const points = Math.min(score, EXPLORER_GOAL);
    progressBar.setAttribute("aria-valuenow", points);
    progressBar.style.setProperty("--progress", `${points / EXPLORER_GOAL * 100}%`);
    progressCount.textContent = `${points} / ${EXPLORER_GOAL}`;
  }

  function resetRound() {
    score = 0;
    winCard.hidden = true;
    updateProgress();
    moveJellyfish(width * 0.5, height * 0.18);
    tentacleX = jellyX;
    tentacleY = jellyY;
    drawTentacles();
    feedback.textContent = "Catch plankton. Dodge rubbish.";
  }

  function enter(replay = false) {
    if (replay) {
      start();
      return;
    }
    resetRound();
    prompt.hidden = false;
    playButton.focus({ preventScroll: true });
  }

  function start() {
    leave();
    resetRound();
    playing = true;
    untilSpawn = 0.12;
    spawnCount = 0;
    lastColumn = -1;
    sameColumnCount = 0;
    previousTime = 0;
    roundTime = 0;
    lastFoodCatch = 0;
    prompt.hidden = true;
    board.focus({ preventScroll: true });
    dragHint.hidden = false;
    frame = requestAnimationFrame(tick);
  }

  function spawnItem() {
    const column = sameColumnCount >= 3
      ? (lastColumn + 1 + Math.floor(Math.random() * 2)) % 3
      : Math.floor(Math.random() * 3);
    sameColumnCount = column === lastColumn ? sameColumnCount + 1 : 1;
    lastColumn = column;
    const x = (column + 0.5) / 3;
    const rubbish = spawnCount >= 2 && spawnCount % 3 === 2;
    const variant = 1 + Math.floor(Math.random() * 3);
    const element = document.createElement("div");
    element.className = `explorer-item ${rubbish ? "explorer-rubbish" : "explorer-plankton"}`;
    element.classList.toggle("explorer-fish-plankton", !rubbish && variant === 1);
    element.style.left = `${x * 100}%`;
    element.style.top = "108%";
    element.style.setProperty("--size", variant);
    element.style.setProperty("--sprite-x", `${(variant - 1) * 50}%`);
    itemsLayer.appendChild(element);
    items.push({ element, x, y: 1.08, radius: element.offsetWidth / 2, points: rubbish ? -1 : 1 });
    spawnCount += 1;
  }

  function catchItem(item) {
    const good = item.points > 0;
    const reactionText = good ? "Yum!" : "Yuck!";
    if (good) {
      lastFoodCatch = roundTime;
      tipHint.hidden = true;
    }
    const change = Math.max(-score, item.points);
    score += change;
    updateProgress();
    feedback.textContent = reactionText;

    const won = score >= EXPLORER_GOAL;
    const expression = good ? "smile" : "frown";
    const expressionChanged = bell.dataset.expression !== expression;
    if (won) leave();
    clearTimeout(reactionTimer);
    bell.dataset.expression = expression;
    reaction.dataset.expression = expression;
    reaction.textContent = reactionText;
    reaction.hidden = false;
    if (expressionChanged && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const mouth = bell.querySelector(good ? ".explorer-smile" : ".explorer-frown");
      mouth?.getAnimations?.().forEach(animation => animation.cancel());
      mouth?.animate?.(
        [{ scale: "0.88 0.55" }, { scale: "1.07 1.12", offset: 0.58 }, { scale: "1" }],
        { duration: 145, easing: "ease-out" },
      );
    }
    reactionTimer = setTimeout(() => {
      delete bell.dataset.expression;
      reaction.hidden = true;
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        bell.querySelector(".explorer-neutral")?.animate?.(
          [{ scale: "1.2 2.2" }, { scale: "1" }],
          { duration: 145, easing: "ease-out" },
        );
      }
    }, 950);
    if (won) {
      winCard.hidden = false;
      showWinBubbles(winBubbles);
      continueButton.focus({ preventScroll: true });
      resetIdleTimer();
      return;
    }

    const effect = document.createElement("div");
    effect.className = `explorer-catch ${good ? "explorer-catch-good" : "explorer-catch-bad"}`;
    effect.style.left = `${item.x * 100}%`;
    effect.style.top = `${Math.min(item.y * 100, 92)}%`;
    const burst = document.createElement("span");
    burst.className = "explorer-catch-burst";
    burst.textContent = good ? "✦" : "!";
    burst.addEventListener("animationend", () => effect.remove(), { once: true });
    effect.appendChild(burst);
    pointsLayer.appendChild(effect);
  }

  function tick(time) {
    const elapsed = previousTime ? Math.min((time - previousTime) / 1000, 0.05) : 0;
    previousTime = time;
    roundTime += elapsed;
    const progress = Math.min(roundTime / EXPLORER_RAMP_SECONDS, 1);
    const speed = EXPLORER_START_SPEED + (EXPLORER_TOP_SPEED - EXPLORER_START_SPEED) * progress;
    untilSpawn -= elapsed;
    if (untilSpawn <= 0) {
      spawnItem();
      untilSpawn += EXPLORER_START_SPAWN_INTERVAL
        + (EXPLORER_MIN_SPAWN_INTERVAL - EXPLORER_START_SPAWN_INTERVAL) * progress;
    }
    const follow = 1 - Math.exp(-elapsed * 8);
    tentacleX += (jellyX - tentacleX) * follow;
    tentacleY += (jellyY - tentacleY) * follow;
    const showTips = (roundTime - lastFoodCatch) % 10 >= 5;
    const tips = drawTentacles(showTips);
    tipHint.hidden = !showTips;
    if (showTips) {
      dragHint.hidden = true;
      tipHint.style.setProperty("--tip-x", `${tentacleX}px`);
      tipHint.style.top = `${tips[1].y + 16}px`;
    }

    for (let i = items.length - 1; i >= 0; i -= 1) {
      const item = items[i];
      const plankton = item.points > 0;
      const catchSpeed = plankton && item.y <= EXPLORER_PLANKTON_SLOW_DEPTH ? EXPLORER_PLANKTON_CATCH_SPEED : 1;
      item.y -= speed * elapsed * catchSpeed;
      const x = item.x * width;
      const y = item.y * height;
      const fadeStart = plankton ? EXPLORER_PLANKTON_FADE_START : EXPLORER_SWIM_DEPTH;
      const fadeEnd = fadeStart - EXPLORER_FADE_DISTANCE;
      const visible = item.y > fadeEnd;
      const caught = visible && tips.some(tip => Math.hypot(x - tip.x, y - tip.y) <= item.radius + tip.radius);
      if (caught || !visible) {
        item.element.remove();
        items.splice(i, 1);
        if (caught) catchItem(item);
        if (!playing) return;
      } else {
        item.element.style.top = `${item.y * 100}%`;
        item.element.style.opacity = Math.min(1, (item.y - fadeEnd) / EXPLORER_FADE_DISTANCE);
      }
    }
    frame = requestAnimationFrame(tick);
  }

  function followPointer(event) {
    const bounds = board.getBoundingClientRect();
    moveJellyfish(event.clientX - bounds.left - board.clientLeft, event.clientY - bounds.top - board.clientTop);
    resetIdleTimer();
  }

  board.addEventListener("pointerdown", event => {
    if (!playing || !event.isPrimary || event.button !== 0) return;
    draggingPointer = event.pointerId;
    board.setPointerCapture(draggingPointer);
    followPointer(event);
  });
  board.addEventListener("pointermove", event => {
    if (event.pointerId === draggingPointer) {
      dragHint.hidden = true;
      followPointer(event);
    }
  });
  board.addEventListener("lostpointercapture", event => {
    if (event.pointerId === draggingPointer) draggingPointer = null;
  });
  playButton.addEventListener("click", start);
  replayButton.addEventListener("click", start);
  leave();
  return { enter, leave };
}
