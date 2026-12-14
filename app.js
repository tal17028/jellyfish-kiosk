const IDLE_RESET_MS = 60000;
const homeScreen = document.getElementById("homeScreen");
const challengeScreen = document.getElementById("challengeScreen");
const explorerScreen = document.getElementById("explorerScreen");
const explorerButton = document.getElementById("explorerButton");
const explorer = setupExplorer(explorerScreen, resetIdleTimer);
const moonScreen = document.getElementById("moonScreen");
const moonSummaryScreen = document.getElementById("moonSummaryScreen");
const moonIntroScreen = document.getElementById("moonIntroScreen");
const moonIntroPlay = document.getElementById("moonIntroPlay");
const moonChoices = document.getElementById("moonChoices");
const moonAnswerButtons = [...moonChoices.querySelectorAll("button")];
const moonQuizFeedback = document.getElementById("moonQuizFeedback");
const moonButton = document.getElementById("moonButton");
const moon = setupMoon(moonScreen, resetIdleTimer);
const mazeScreen = document.getElementById("mazeScreen");
const mazeSummaryScreen = document.getElementById("mazeSummaryScreen");
const mazeButton = document.getElementById("mazeButton");
const mazeIntroScreen = document.getElementById("mazeIntroScreen");
const mazeLightQuiz = document.getElementById("mazeLightQuiz");
const mazeBloomQuiz = document.getElementById("mazeBloomQuiz");
const mazeIntroPlay = document.getElementById("mazeIntroPlay");
const maze = setupMaze(mazeScreen, resetIdleTimer);
const startButton = document.getElementById("altStartButton");
const challengeHomeButton = document.getElementById("challengeHomeButton");
const junoButton = document.getElementById("junoButton");
const junoImage = document.getElementById("junoImage");

let idleTimer = 0;
let junoLaughTimer = 0;
let lastClickBubbleAt = 0;
let bubbleSwipe = null;
let currentScreen = "home";
function switchScreen(nextScreen) {
  if (nextScreen === currentScreen) return;
  const previousScreen = currentScreen;
  if (previousScreen === "explorer") explorer.leave();
  if (previousScreen === "moon") moon.leave();
  if (previousScreen === "maze") maze.leave();
  currentScreen = nextScreen;
  for (const [name, screen] of Object.entries({
    home: homeScreen, challenge: challengeScreen, explorer: explorerScreen,
    moonIntro: moonIntroScreen, moon: moonScreen, mazeIntro: mazeIntroScreen, maze: mazeScreen,
    moonSummary: moonSummaryScreen, mazeSummary: mazeSummaryScreen,
  })) {
    screen.classList.toggle("is-active", name === nextScreen);
    screen.inert = name !== nextScreen;
  }
  if (nextScreen === "home") {
    startButton.classList.remove("is-starting");
  }
  if (nextScreen !== "challenge") resetJunoLaugh();
  if (nextScreen === "explorer") explorer.enter();
  if (nextScreen === "moonIntro") {
    for (const button of moonAnswerButtons) {
      button.disabled = false;
      button.removeAttribute("data-result");
    }
    moonQuizFeedback.textContent = "";
    moonQuizFeedback.removeAttribute("data-result");
    moonIntroPlay.hidden = true;
    moonAnswerButtons[0].focus({ preventScroll: true });
  }
  if (nextScreen === "moon") moon.enter();
  if (nextScreen === "mazeIntro") {
    for (const button of mazeIntroScreen.querySelectorAll("[data-maze-answer]")) {
      button.disabled = false;
      button.removeAttribute("data-result");
    }
    for (const feedback of mazeIntroScreen.querySelectorAll(".quiz-feedback")) {
      feedback.textContent = "";
      feedback.removeAttribute("data-result");
    }
    for (const button of mazeIntroScreen.querySelectorAll(".game-quiz-next")) button.hidden = true;
    mazeLightQuiz.hidden = false;
    mazeBloomQuiz.hidden = true;
    mazeLightQuiz.querySelector("[data-maze-answer]").focus({ preventScroll: true });
  }
  if (nextScreen === "maze") maze.enter();
  if (nextScreen === "moonSummary") document.getElementById("moonSummaryHome").focus({ preventScroll: true });
  if (nextScreen === "mazeSummary") document.getElementById("mazeSummaryHome").focus({ preventScroll: true });
  if (nextScreen === "challenge") {
    const returnButton = {
      moonIntro: moonButton, moonSummary: moonButton,
      mazeIntro: mazeButton, mazeSummary: mazeButton,
    }[previousScreen] ?? explorerButton;
    returnButton.focus({ preventScroll: true });
  }
  if (previousScreen === "challenge" && ["explorer", "moonIntro", "mazeIntro"].includes(nextScreen)) {
    showRoundStartRipple(document.getElementById("app"));
  }
  resetIdleTimer();
}

function resetIdleTimer() {
  window.clearTimeout(idleTimer);
  if (currentScreen !== "home") {
    idleTimer = window.setTimeout(() => switchScreen("home"), IDLE_RESET_MS);
  }
}

function showRoundStartRipple(board, origin) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  board.querySelector(".game-start-ripple")?.remove();
  const ripple = document.createElement("div");
  ripple.className = "game-start-ripple";
  if (origin) {
    ripple.classList.add("game-start-ripple-local");
    ripple.style.setProperty("--ripple-x", `${origin.x}px`);
    ripple.style.setProperty("--ripple-y", `${origin.y}px`);
    ripple.style.setProperty("--ripple-size", `${origin.size}px`);
  }
  ripple.setAttribute("aria-hidden", "true");
  board.appendChild(ripple);
  window.setTimeout(() => ripple.remove(), 880);
}

function showWinBubbles(layer) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const bubbleColors = ["#6ff6ff", "#6affab", "#ff96dc", "#baa1ff", "#ffe17b", "#ff9d7c", "#a7edff"];
  const bubbles = Array.from({ length: 112 }, (_, index) => {
    const bubble = document.createElement("span");
    const fromLeft = index % 2 === 0;
    bubble.className = "victory-bubble";
    bubble.style.left = `${fromLeft ? 4 + Math.random() * 28 : 96 - Math.random() * 28}%`;
    bubble.style.setProperty("--bubble-color", bubbleColors[Math.floor(index / 2) % bubbleColors.length]);
    bubble.style.setProperty("--bubble-size", `${16 + Math.random() * 68}px`);
    bubble.style.setProperty("--bubble-drift", `${(fromLeft ? 1 : -1) * (4 + Math.random() * 38)}vw`);
    bubble.style.setProperty("--bubble-rise", `-${34 + Math.random() * 54}vh`);
    bubble.style.animationDelay = `${Math.floor(index / 28) * 400 + Math.random() * 220}ms`;
    bubble.addEventListener("animationend", () => bubble.remove(), { once: true });
    return bubble;
  });
  layer.replaceChildren(...bubbles);
}

function makeClickBubbles(event) {
  if (currentScreen === "explorer" || currentScreen === "moon" || currentScreen === "maze") return;
  if (event.pointerType === "mouse" && event.button !== 0) return;
  const now = Date.now();
  if (event.type === "pointerdown" && event.isPrimary && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    bubbleSwipe = { id: event.pointerId, screen: currentScreen, x: event.clientX, y: event.clientY, time: now };
  }
  if (event.type === "click" && now - lastClickBubbleAt < 120) return;
  lastClickBubbleAt = now;
  emitTouchBubbles(event.clientX, event.clientY, 3);
}

function makeSwipeBubbles(event) {
  const swipe = bubbleSwipe;
  if (!swipe || swipe.id !== event.pointerId || swipe.screen !== currentScreen || !event.buttons) return;
  const now = Date.now();
  const dx = event.clientX - swipe.x;
  const dy = event.clientY - swipe.y;
  const count = Math.min(4, Math.floor(Math.hypot(dx, dy) / 13));
  if (now - swipe.time < 24 || !count) return;
  for (let step = 1; step <= count; step++) {
    emitTouchBubbles(swipe.x + dx * step / count, swipe.y + dy * step / count, 1, true);
  }
  Object.assign(swipe, { x: event.clientX, y: event.clientY, time: now });
}

function stopBubbleSwipe(event) {
  if (bubbleSwipe?.id === event.pointerId) bubbleSwipe = null;
}

function emitTouchBubbles(x, y, count, trail = false) {
  const layer = document.querySelector(".click-bubbles") || document.body.appendChild(Object.assign(document.createElement("div"), { className: "click-bubbles" }));
  for (let i = 0; i < count; i += 1) {
    const bubble = document.createElement("img");
    bubble.src = "assets/click-bubble.png";
    bubble.alt = "";
    bubble.className = "click-bubble";
    const size = 12 + Math.random() * 20;
    const jitter = trail ? 8 : 24;
    const drift = trail ? 24 : 60;
    bubble.style.cssText = `left:${x - size / 2 + (Math.random() - 0.5) * jitter}px;top:${y - size / 2 + (Math.random() - 0.5) * 16}px;width:${size}px;--drift:${(Math.random() - 0.5) * drift}px;--rise:${75 + Math.random() * 75}px;--spin:${(Math.random() - 0.5) * 45}deg;--bubble-time:${1.35 + Math.random() * 0.65}s;--bubble-delay:${i * 0.05}s`;
    layer.appendChild(bubble);
    bubble.addEventListener("animationend", () => bubble.remove(), { once: true });
  }
}

function startExperience(event) {
  const button = event.currentTarget || startButton;
  if (button.classList.contains("is-starting")) {
    event.stopPropagation();
    return;
  }

  const rect = button.getBoundingClientRect();
  button.classList.add("is-starting");
  createBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
  createSoftBubbles(button, 7);

  window.setTimeout(() => switchScreen("challenge"), 260);
  event.stopPropagation();
}

function tickleJuno(event) {
  if (currentScreen !== "challenge" || junoButton.classList.contains("giggling")) {
    return;
  }

  event.stopPropagation();
  window.clearTimeout(junoLaughTimer);
  junoButton.classList.add("giggling");
  junoImage.src = "assets/juno-laughing-normalized.png";
  makeLaughWords(junoButton, () => resetJunoLaugh());
  junoLaughTimer = window.setTimeout(resetJunoLaugh, 2000);
  resetIdleTimer();
}

function resetJunoLaugh() {
  window.clearTimeout(junoLaughTimer);

  junoImage.src = "assets/juno.png";
  junoButton.classList.remove("giggling");
  junoButton.querySelector(".laugh-words")?.remove();
}

function makeLaughWords(button, onComplete) {
  button.querySelector(".laugh-words")?.remove();
  const layer = document.createElement("span");
  layer.className = "laugh-words";

  ["Ha!", "Ha!", "Ha!"].forEach((text, index) => {
    const word = document.createElement("span");
    word.className = "laugh-word";
    word.textContent = text;
    word.style.setProperty("--laugh-x", `${-55 + index * 55}px`);
    word.style.setProperty("--laugh-y", `${115 + index * 24}px`);
    word.style.setProperty("--laugh-rotate", `${-12 + index * 12}deg`);
    word.style.setProperty("--laugh-delay", `${index * 0.16}s`);
    layer.appendChild(word);
    if (index === 2) {
      word.addEventListener("animationend", onComplete, { once: true });
    }
  });

  button.appendChild(layer);
}

function createBurst(x, y) {
  const burst = document.createElement("span");
  burst.className = "burst";
  burst.style.setProperty("--x", `${x}px`);
  burst.style.setProperty("--y", `${y}px`);
  burst.addEventListener("animationend", () => burst.remove(), { once: true });
  document.body.appendChild(burst);
}

function createSoftBubbles(target, count) {
  const rect = target.getBoundingClientRect();
  for (let i = 0; i < count; i += 1) {
    const bubble = document.createElement("span");
    bubble.className = "friend-spark";
    bubble.style.setProperty("--x", `${rect.left + randomBetween(rect.width * 0.25, rect.width * 0.75)}px`);
    bubble.style.setProperty("--y", `${rect.top + randomBetween(rect.height * 0.2, rect.height * 0.8)}px`);
    bubble.style.setProperty("--dx", `${randomBetween(-26, 26)}px`);
    bubble.style.setProperty("--dy", `${randomBetween(-90, -42)}px`);
    bubble.style.setProperty("--s", `${randomBetween(9, 17)}px`);
    bubble.style.setProperty("--dur", `${randomBetween(620, 900)}ms`);
    bubble.addEventListener("animationend", () => bubble.remove(), { once: true });
    document.body.appendChild(bubble);
  }
}

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

["pointerdown", "keydown", "pointerup"].forEach((eventName) => {
  window.addEventListener(eventName, resetIdleTimer, { passive: true });
});

document.addEventListener("pointerdown", makeClickBubbles);
document.getElementById("app").addEventListener("dragstart", event => {
  if (event.target instanceof HTMLImageElement) event.preventDefault();
});
document.addEventListener("pointermove", makeSwipeBubbles, { passive: true });
document.addEventListener("pointerup", stopBubbleSwipe, { passive: true });
document.addEventListener("pointercancel", stopBubbleSwipe, { passive: true });
document.addEventListener("click", makeClickBubbles);
startButton.addEventListener("click", startExperience);
junoButton.addEventListener("click", tickleJuno);
challengeHomeButton.addEventListener("click", () => switchScreen("home"));
for (const button of document.querySelectorAll("[data-result-home]")) {
  button.addEventListener("click", () => switchScreen("challenge"));
}
explorerButton.addEventListener("click", () => switchScreen("explorer"));
document.getElementById("explorerContinue").addEventListener("click", () => switchScreen("challenge"));
document.getElementById("explorerBack").addEventListener("click", () => switchScreen("challenge"));
moonButton.addEventListener("click", () => switchScreen("moonIntro"));
moonChoices.addEventListener("click", (event) => {
  const answer = event.target.closest("[data-moon-answer]");
  if (!answer || answer.disabled) return;
  for (const button of moonAnswerButtons) button.removeAttribute("data-result");
  if (answer.dataset.moonAnswer === "false") {
    answer.dataset.result = "wrong";
    moonQuizFeedback.dataset.result = "wrong";
    moonQuizFeedback.textContent = "Try again. Which animal might swallow a floating jellyfish?";
    return;
  }
  for (const button of moonAnswerButtons) button.disabled = true;
  answer.dataset.result = "correct";
  moonQuizFeedback.dataset.result = "correct";
  moonQuizFeedback.textContent = "Correct! Leatherback sea turtles eat mostly jellyfish and other soft-bodied animals.";
  moonIntroPlay.hidden = false;
  moonIntroPlay.focus({ preventScroll: true });
});
moonIntroPlay.addEventListener("click", () => switchScreen("moon"));
document.getElementById("moonIntroBack").addEventListener("click", () => switchScreen("challenge"));
document.getElementById("moonBack").addEventListener("click", () => switchScreen("moonIntro"));
document.getElementById("moonContinue").addEventListener("click", () => switchScreen("moonSummary"));
mazeButton.addEventListener("click", () => switchScreen("mazeIntro"));
mazeIntroScreen.addEventListener("click", (event) => {
  const answer = event.target.closest("[data-maze-answer]");
  if (!answer || answer.disabled) return;
  const quiz = answer.closest(".game-quiz");
  const feedback = quiz.querySelector(".quiz-feedback");
  const nextButton = quiz.querySelector(".game-quiz-next");
  const correct = answer.dataset.mazeAnswer === "true";
  const buttons = quiz.querySelectorAll("[data-maze-answer]");
  for (const button of buttons) button.removeAttribute("data-result");
  if (quiz === mazeBloomQuiz && !correct) {
    answer.dataset.result = "wrong";
    feedback.textContent = "Try again!";
    feedback.dataset.result = "wrong";
    return;
  }
  for (const button of buttons) {
    button.disabled = true;
    if (button.dataset.mazeAnswer === "true") button.dataset.result = "correct";
  }
  if (!correct) answer.dataset.result = "wrong";
  const explanation = quiz === mazeLightQuiz
    ? "This is bioluminescence. In crystal jellies, for example, calcium activates a protein called aequorin, triggering a reaction that produces light."
    : "Ocean currents can carry jellyfish together, forming a bloom.";
  const result = correct ? "Correct!" : "The answer is true.";
  feedback.textContent = `${result} ${explanation}`;
  feedback.dataset.result = correct ? "correct" : "wrong";
  nextButton.hidden = false;
  nextButton.focus({ preventScroll: true });
});
mazeIntroPlay.addEventListener("click", () => {
  mazeLightQuiz.hidden = true;
  mazeBloomQuiz.hidden = false;
  mazeBloomQuiz.querySelector("[data-maze-answer]").focus({ preventScroll: true });
});
document.getElementById("mazeBloomPlay").addEventListener("click", () => switchScreen("maze"));
document.getElementById("mazeIntroBack").addEventListener("click", () => {
  if (mazeBloomQuiz.hidden) {
    switchScreen("challenge");
    return;
  }
  mazeBloomQuiz.hidden = true;
  mazeLightQuiz.hidden = false;
  mazeIntroPlay.focus({ preventScroll: true });
});
document.getElementById("mazeBack").addEventListener("click", () => switchScreen("mazeIntro"));
document.getElementById("mazeContinue").addEventListener("click", () => switchScreen("mazeSummary"));
