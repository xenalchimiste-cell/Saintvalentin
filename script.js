const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

function nowMs() {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function restartGif(imgEl) {
  if (!imgEl) return;
  const src = imgEl.getAttribute("src");
  if (!src) return;
  const base = src.split("?")[0];
  // Astuce iOS/Safari: recharger le GIF au moment où il devient visible
  imgEl.setAttribute("src", `${base}?v=${Date.now()}`);
}

function createTvStatic(canvas) {
  if (!canvas) return { start() {}, stop() {} };
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return { start() {}, stop() {} };

  let raf = null;
  let running = false;
  let imageData = null;
  let data = null;
  let w = 0;
  let h = 0;

  const SCALE = 3; // plus grand => plus "gros grain" + plus performant

  function resize() {
    w = Math.max(160, Math.floor(window.innerWidth / SCALE));
    h = Math.max(160, Math.floor(window.innerHeight / SCALE));
    canvas.width = w;
    canvas.height = h;
    ctx.imageSmoothingEnabled = false;
    imageData = ctx.createImageData(w, h);
    data = imageData.data;
  }

  function drawFrame() {
    if (!running || !imageData || !data) return;

    // Remplit l'image avec du bruit (noir/blanc)
    for (let i = 0; i < data.length; i += 4) {
      const v = (Math.random() * 255) | 0;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }

    // Ajoute quelques bandes "parasites" horizontales
    const bands = 2 + ((Math.random() * 3) | 0);
    for (let b = 0; b < bands; b += 1) {
      const y = (Math.random() * h) | 0;
      const thickness = 1 + ((Math.random() * 3) | 0);
      const boost = 140 + ((Math.random() * 110) | 0);

      for (let yy = y; yy < Math.min(h, y + thickness); yy += 1) {
        let idx = (yy * w) * 4;
        for (let x = 0; x < w; x += 1) {
          const v = Math.min(255, (data[idx] + boost) | 0);
          data[idx] = v;
          data[idx + 1] = v;
          data[idx + 2] = v;
          idx += 4;
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);

    raf = requestAnimationFrame(drawFrame);
  }

  function start() {
    if (running) return;
    running = true;
    resize();
    window.addEventListener("resize", resize);

    if (prefersReducedMotion()) {
      // une seule frame, sans animation
      drawFrame();
      stop();
      return;
    }

    raf = requestAnimationFrame(drawFrame);
  }

  function stop() {
    if (!running) return;
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    window.removeEventListener("resize", resize);
  }

  return { start, stop };
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function setupNoTitleSequence({
  noBtn,
  titleEl,
  hintEl,
  terminalOverlayEl,
  terminalTextEl,
  terminalInputEl,
  mainEl,
  yesBtn,
  onTerminalChoice,
}) {
  const messages = [
    "tes sur ?",
    "j'ai envie de pleurer..",
    "Mon coeur se brise",
    "tu va le regretter",
    "ok..tu l'auras voulu..",
  ];

  let i = 0;
  let launched = false;

  function bumpTitle() {
    if (!titleEl) return;
    titleEl.classList.add("title--shake");
    window.setTimeout(() => titleEl.classList.remove("title--shake"), 180);
  }

  async function launchTerminal() {
    if (launched) return;
    launched = true;

    // Verrouille les boutons
    noBtn.disabled = true;
    if (yesBtn) yesBtn.disabled = true;

    if (hintEl) hintEl.textContent = "…";

    // Petite pause dramatique
    await sleep(350);

    if (terminalOverlayEl) terminalOverlayEl.hidden = false;
    if (mainEl) mainEl.setAttribute("aria-hidden", "true");

    const choice = await runFakeTerminal({ terminalTextEl, terminalInputEl });
    if (onTerminalChoice) onTerminalChoice(choice);
  }

  noBtn.addEventListener("click", async (e) => {
    e.preventDefault();
    if (launched) return;

    const msg = messages[i] ?? messages[messages.length - 1];
    if (titleEl) titleEl.textContent = msg;
    bumpTitle();

    i += 1;

    if (hintEl) {
      const remaining = Math.max(0, messages.length - i);
      hintEl.textContent =
        remaining > 0
          ? `Dernière chance… (${remaining})`
          : "Ok…";
    }

    if (i >= messages.length) {
      await launchTerminal();
    }
  });
}

async function runFakeTerminal({ terminalTextEl, terminalInputEl }) {
  if (!terminalTextEl) return "N";

  const prompt = "macbookair@love ~ % ";
  const lines = [
    `${prompt}whoami`,
    "valentine",
    `${prompt}date`,
    new Date().toString(),
    `${prompt}echo "initialisation du mode hacker..."`,
    "initialisation du mode hacker...",
    `${prompt}loading --module=coeur --verbose`,
    "[#####...............] 23%",
    "[##########..........] 52%",
    "[################....] 81%",
    "[####################] 100%",
    `${prompt}sudo love --enable`,
    "Password:",
    "********",
    "love: enabled ✓",
    `${prompt}cat /dev/feelings`,
    "ERROR: heartbreak detected",
    `${prompt}patch --apply fix_heartbreak.patch`,
    "Applying patch...",
    "Patch applied successfully ✓",
    `${prompt}launch --program=saint-valentin.app`,
    "Starting…",
    "ACCESS GRANTED ✅",
    "",
    ">>> SYSTEM MESSAGE:",
    ">>> Tu as déclenché le mode 'hacker'…",
    ">>> mais je hacke juste ton coeur.",
    "",
  ];

  terminalTextEl.textContent = "";

  // Typing effect
  for (let li = 0; li < lines.length; li += 1) {
    const line = lines[li];
    await typeLine(terminalTextEl, line + "\n", { minDelay: 8, maxDelay: 26 });

    // Scroll auto vers le bas
    const parent = terminalTextEl.parentElement;
    if (parent) parent.scrollTop = parent.scrollHeight;

    // Petites pauses après certaines lignes
    if (line.includes("Password:")) await sleep(350);
    if (line.includes("Applying patch")) await sleep(250);
    if (line.includes("ACCESS GRANTED")) await sleep(450);
  }

  const choice = await askTerminalYesNo({
    terminalTextEl,
    terminalInputEl,
    promptPrefix: prompt,
  });

  return choice;
}

async function askTerminalYesNo({
  terminalTextEl,
  terminalInputEl,
  promptPrefix,
}) {
  const q = "Toujours pas ? (O/N) ";
  await typeLine(terminalTextEl, `${promptPrefix}${q}`, { minDelay: 8, maxDelay: 22 });

  // Force le focus (important sur mobile)
  if (terminalInputEl) {
    terminalInputEl.value = "";
    terminalInputEl.focus({ preventScroll: true });
  }

  return await new Promise((resolve) => {
    let buffer = "";
    let done = false;

    const cleanup = () => {
      done = true;
      window.removeEventListener("keydown", onKeyDown, true);
      terminalInputEl?.removeEventListener("keydown", onKeyDown, true);
      terminalInputEl?.blur();
    };

    const accept = async (c) => {
      if (done) return;
      cleanup();
      await sleep(120);
      terminalTextEl.textContent += "\n";
      resolve(c);
    };

    const onKeyDown = (e) => {
      if (done) return;

      const key = e.key;
      const k = (key || "").toUpperCase();

      // Autorise backspace pour effacer la lettre
      if (key === "Backspace") {
        e.preventDefault();
        if (buffer.length > 0) {
          buffer = "";
          terminalTextEl.textContent = terminalTextEl.textContent.slice(0, -1);
        }
        return;
      }

      if (key === "Enter") {
        e.preventDefault();
        if (buffer === "O" || buffer === "N") accept(buffer);
        return;
      }

      if (k === "O" || k === "N") {
        e.preventDefault();
        if (buffer.length === 0) {
          buffer = k;
          terminalTextEl.textContent += k;
          // Auto-valide sans Enter (plus simple)
          accept(k);
        }
        return;
      }

      // Ignore le reste
      e.preventDefault();
    };

    // Capture sur input (mobile) + window (desktop)
    terminalInputEl?.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keydown", onKeyDown, true);
  });
}

async function typeLine(el, text, { minDelay, maxDelay }) {
  if (prefersReducedMotion()) {
    el.textContent += text;
    return;
  }
  for (let i = 0; i < text.length; i += 1) {
    el.textContent += text[i];
    await sleep(rand(minDelay, maxDelay));
  }
}

function setupConfetti(canvas) {
  const ctx = canvas.getContext("2d");
  let w = 0;
  let h = 0;
  let raf = null;
  let particles = [];

  const colors = ["#ff4d94", "#ff7ab6", "#ff3b6b", "#ffd1e2", "#ffffff"];

  function resize() {
    const dpr = Math.max(1, Math.floor(window.devicePixelRatio || 1));
    w = Math.floor(window.innerWidth);
    h = Math.floor(window.innerHeight);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function burst(count = 160) {
    if (prefersReducedMotion()) return;

    const originX = w / 2;
    const originY = Math.min(h * 0.35, 260);

    const next = [];
    for (let i = 0; i < count; i += 1) {
      const a = rand(-Math.PI, 0);
      const speed = rand(2.2, 7.2);
      next.push({
        x: originX + rand(-40, 40),
        y: originY + rand(-20, 20),
        vx: Math.cos(a) * speed + rand(-0.6, 0.6),
        vy: Math.sin(a) * speed + rand(-0.6, 0.6),
        g: rand(0.06, 0.12),
        s: rand(4, 9),
        r: rand(0, Math.PI),
        vr: rand(-0.2, 0.2),
        c: colors[(Math.random() * colors.length) | 0],
        life: rand(1400, 2200),
        born: nowMs(),
      });
    }
    particles = particles.concat(next);
    start();
  }

  function step() {
    ctx.clearRect(0, 0, w, h);
    const t = nowMs();
    particles = particles.filter((p) => t - p.born < p.life);

    for (const p of particles) {
      p.vy += p.g;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      ctx.globalAlpha = clamp(1 - (t - p.born) / p.life, 0, 1);
      ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.8);
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    if (particles.length > 0) {
      raf = requestAnimationFrame(step);
    } else {
      raf = null;
      ctx.clearRect(0, 0, w, h);
    }
  }

  function start() {
    if (raf) return;
    raf = requestAnimationFrame(step);
  }

  resize();
  window.addEventListener("resize", resize);

  return { burst, resize };
}

function main() {
  const actionsEl = document.getElementById("actions");
  const yesBtn = document.getElementById("yesBtn");
  const noBtn = document.getElementById("noBtn");
  const hintEl = document.getElementById("hint");
  const titleEl = document.getElementById("pageTitle");
  const questionView = document.getElementById("questionView");
  const resultView = document.getElementById("resultView");
  const restartBtn = document.getElementById("restartBtn");
  const yesGifEl = document.getElementById("yesGif");
  const confettiCanvas = document.getElementById("confetti");
  const mainEl = document.querySelector("main.wrap");
  const terminalOverlayEl = document.getElementById("terminalOverlay");
  const terminalTextEl = document.getElementById("terminalText");
  const terminalInputEl = document.getElementById("terminalInput");
  const hackerViewEl = document.getElementById("hackerView");
  const hackerYesBtn = document.getElementById("hackerYesBtn");
  const hackerNoBtn = document.getElementById("hackerNoBtn");
  const tvViewEl = document.getElementById("tvView");
  const tvNoiseCanvasEl = document.getElementById("tvNoiseCanvas");
  const finalViewEl = document.getElementById("finalView");
  const destroyViewEl = document.getElementById("destroyView");
  const destroyCountEl = document.getElementById("destroyCount");

  if (!actionsEl || !yesBtn || !noBtn || !confettiCanvas) return;

  const confetti = setupConfetti(confettiCanvas);
  const tvStatic = createTvStatic(tvNoiseCanvasEl);
  let tvToFinalTimeout = null;

  const showMain = () => {
    if (mainEl) {
      mainEl.hidden = false;
      mainEl.removeAttribute("aria-hidden");
    }
    if (finalViewEl) finalViewEl.hidden = true;
    if (tvToFinalTimeout) window.clearTimeout(tvToFinalTimeout);
    tvToFinalTimeout = null;
    tvStatic.stop();
  };

  const hideMain = () => {
    if (mainEl) {
      mainEl.hidden = true;
      mainEl.setAttribute("aria-hidden", "true");
    }
  };

  const hideTerminal = () => {
    if (terminalOverlayEl) terminalOverlayEl.hidden = true;
  };

  const showYesSuccess = () => {
    showMain();
    if (hackerViewEl) hackerViewEl.hidden = true;
    hideTerminal();
    if (questionView) questionView.hidden = true;
    if (resultView) resultView.hidden = false;
    restartGif(yesGifEl);
    confetti.burst(220);
  };

  const showHacker = () => {
    hideTerminal();
    hideMain();
    if (tvViewEl) tvViewEl.hidden = true;
    if (finalViewEl) finalViewEl.hidden = true;
    if (destroyViewEl) destroyViewEl.hidden = true;
    if (hackerViewEl) hackerViewEl.hidden = false;
    if (tvToFinalTimeout) window.clearTimeout(tvToFinalTimeout);
    tvToFinalTimeout = null;
    tvStatic.stop();
  };

  const showFinal = () => {
    hideTerminal();
    hideMain();
    if (hackerViewEl) hackerViewEl.hidden = true;
    if (destroyViewEl) destroyViewEl.hidden = true;
    if (tvViewEl) tvViewEl.hidden = true;
    if (finalViewEl) finalViewEl.hidden = false;
    if (tvToFinalTimeout) window.clearTimeout(tvToFinalTimeout);
    tvToFinalTimeout = null;
    tvStatic.stop();
  };

  const showTv = () => {
    hideTerminal();
    hideMain();
    if (hackerViewEl) hackerViewEl.hidden = true;
    if (destroyViewEl) destroyViewEl.hidden = true;
    if (tvViewEl) tvViewEl.hidden = false;
    if (finalViewEl) finalViewEl.hidden = true;
    if (tvToFinalTimeout) window.clearTimeout(tvToFinalTimeout);
    tvStatic.start();
    tvToFinalTimeout = window.setTimeout(showFinal, 5000);
  };

  const showDestroyCountdown = async (seconds = 5) => {
    hideTerminal();
    hideMain();
    if (hackerViewEl) hackerViewEl.hidden = true;
    if (tvViewEl) tvViewEl.hidden = true;
    if (finalViewEl) finalViewEl.hidden = true;
    if (destroyViewEl) destroyViewEl.hidden = false;
    if (tvToFinalTimeout) window.clearTimeout(tvToFinalTimeout);
    tvToFinalTimeout = null;
    tvStatic.stop();

    let t = seconds;
    if (destroyCountEl) destroyCountEl.textContent = String(t);

    // Compte à rebours (5..1), puis bascule
    while (t > 1) {
      await sleep(1000);
      t -= 1;
      if (destroyCountEl) destroyCountEl.textContent = String(t);
    }
    await sleep(1000);
    showTv();
  };

  const onTerminalChoice = (choice) => {
    if (choice === "O") showYesSuccess();
    else showHacker();
  };

  setupNoTitleSequence({
    noBtn,
    titleEl,
    hintEl,
    terminalOverlayEl,
    terminalTextEl,
    terminalInputEl,
    mainEl,
    yesBtn,
    onTerminalChoice,
  });

  yesBtn.addEventListener("click", showYesSuccess);

  hackerYesBtn?.addEventListener("click", () => {
    showYesSuccess();
  });

  hackerNoBtn?.addEventListener("click", () => {
    showDestroyCountdown(5);
  });

  // Sur l'écran "TV sans chaîne", un tap/clic redémarre
  tvViewEl?.addEventListener("click", () => window.location.reload());
  tvViewEl?.addEventListener("touchstart", () => window.location.reload(), {
    passive: true,
  });

  // Sur l'écran final, un tap/clic redémarre aussi
  finalViewEl?.addEventListener("click", () => window.location.reload());
  finalViewEl?.addEventListener("touchstart", () => window.location.reload(), {
    passive: true,
  });

  restartBtn?.addEventListener("click", () => {
    window.location.reload();
  });
}

document.addEventListener("DOMContentLoaded", main);
