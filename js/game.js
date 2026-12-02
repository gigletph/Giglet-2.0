// Pond Hop: Shift Rush — Interactive 2D Student Mini-Game for Giglet
import { POND_REWARDS, computePondRewards } from "./logic.js";

let activeCleanup = null;

export function destroyPondGame() {
  if (typeof activeCleanup === "function") {
    activeCleanup();
    activeCleanup = null;
  }
}

export function mountPondGame(container, { stats, onSaveStats, onDone } = {}) {
  destroyPondGame();
  if (!container) return;

  let gameState = "TITLE_MENU"; // TITLE_MENU | PLAYING | PAUSED | GAME_OVER
  let difficulty = "chill"; // chill | rush
  let muted = false;
  let score = 0;
  let coinsCaught = 0;
  let streak = 0;
  let bestRunStreak = 0;
  let lives = 3;
  let shield = false;
  let feverTicks = 0;
  let currentLane = 1;
  let frogX = 0.5;
  let hopScale = 1;
  let hopHeight = 0;
  let speedMul = 1;
  let items = [];
  let particles = [];
  let floats = [];
  let spawnTimer = 0;
  let lastTs = 0;
  let rafId = null;
  let audioCtx = null;

  const bestScore = Number(stats?.best || 0);
  const totalXp = Number(stats?.xp || 0);
  const totalCoins = Number(stats?.coins || 0);
  const gamesPlayed = Number(stats?.plays || 0);
  let lastUnlockedCount = computePondRewards(stats).unlocked.length;

  const playFx = (kind) => {
    if (muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      if (kind === "hop") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (kind === "coin") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.setValueAtTime(880, now + 0.06);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.17);
      } else if (kind === "lotus") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(523, now);
        osc.frequency.setValueAtTime(659, now + 0.06);
        osc.frequency.setValueAtTime(784, now + 0.12);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (kind === "hit") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.18);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.21);
      } else if (kind === "shield") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(980, now + 0.18);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.21);
      }
    } catch {}
  };

  container.innerHTML = `
    <div class="card pond-game-card">
      <div class="pond-hud">
        <div class="pond-hud-metrics">
          <span>🪙 Score: <b id="pg-score">0</b></span>
          <span>🔥 Streak: <b id="pg-streak">0</b></span>
          <span id="pg-lives">❤️❤️❤️</span>
          <span>🏆 Best: <b id="pg-best">${bestScore}</b></span>
          <span id="pg-fever" class="chip sun" style="display:none;margin:0">☀️ 2× FEVER!</span>
        </div>
        <div class="pond-hud-actions">
          <button type="button" class="btn sm alt" id="pg-mute" aria-label="Toggle game sound">🔊 Sound</button>
          <button type="button" class="btn sm alt" id="pg-pause" style="display:none">Pause</button>
        </div>
      </div>

      <div class="pond-stage">
        <canvas class="pond-canvas" id="pg-canvas" aria-label="Pond Hop mini-game canvas"></canvas>
        <div class="pond-overlay" id="pg-overlay"></div>
      </div>

      <div class="pond-ctrl-row" aria-label="Lane hop controls">
        <button type="button" class="pond-lane-btn" data-lane="0">⬅ Left Pad</button>
        <button type="button" class="pond-lane-btn on" data-lane="1">🪷 Center Pad</button>
        <button type="button" class="pond-lane-btn" data-lane="2">Right Pad ➡</button>
      </div>
      <p class="note" style="margin:10px 0 0;text-align:center">
        Swipe or slide your finger across the pond (or tap pads / <b>← →</b>). Catch 🪙 coins, 🪷 lilies, and 🛡️ shields — dodge ⚡ storms and ⚠ scam traps!
      </p>
      <div id="pg-rewards-box" class="pond-rewards-strip"></div>
    </div>
  `;

  const canvas = container.querySelector("#pg-canvas");
  const overlay = container.querySelector("#pg-overlay");
  const scoreEl = container.querySelector("#pg-score");
  const streakEl = container.querySelector("#pg-streak");
  const livesEl = container.querySelector("#pg-lives");
  const bestEl = container.querySelector("#pg-best");
  const feverEl = container.querySelector("#pg-fever");
  const muteBtn = container.querySelector("#pg-mute");
  const pauseBtn = container.querySelector("#pg-pause");
  const laneBtns = [...container.querySelectorAll(".pond-lane-btn")];
  const ctx = canvas.getContext("2d");

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(320, Math.round(rect.width * dpr));
    canvas.height = Math.max(300, Math.round(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const laneCenterX = (lane, w) => w * (0.2 + lane * 0.3);

  const updateHud = () => {
    scoreEl.textContent = String(score);
    streakEl.textContent = String(streak);
    livesEl.textContent =
      (lives > 0 ? "❤️".repeat(lives) : "💔") + (shield ? " 🛡️" : "");
    feverEl.style.display = feverTicks > 0 ? "inline-flex" : "none";
    laneBtns.forEach((b, idx) => b.classList.toggle("on", idx === currentLane));
    pauseBtn.style.display = gameState === "PLAYING" || gameState === "PAUSED" ? "inline-flex" : "none";
    pauseBtn.textContent = gameState === "PAUSED" ? "Resume" : "Pause";
  };

  const rewardsBox = container.querySelector("#pg-rewards-box");
  const renderRewardsBox = () => {
    if (!rewardsBox) return;
    const rw = computePondRewards(stats);
    rewardsBox.innerHTML = `
      <div class="pond-rw-head">
        <div>
          <b>🎁 What are Pond Coins & Score for?</b>
          <div class="note">Every run boosts your <b>Giglet Passport Rank</b> (Tadpole → Pond Legend), unlocks <b>Gigi Mascot Accessories</b>, and earns the <b>🛡️ Scam-Spotter Ready</b> badge that employers see on your applications!</div>
        </div>
        <span class="chip sun">🪙 ${rw.stats.coins} Banked Coins · 🏆 ${rw.unlocked.length}/${POND_REWARDS.length} Unlocked</span>
      </div>
      ${
        rw.next
          ? `<div class="pond-rw-next">
              <div class="xp-head"><span>Next Reward: <b>${rw.next.icon} ${rw.next.title}</b> (${rw.next.reqLabel})</span><span>${rw.next.current}/${rw.next.target}</span></div>
              <div class="xp-bar"><i class="xp-fill" style="width:${rw.next.pct}%"></i></div>
            </div>`
          : `<div class="chip v" style="margin-top:8px">🌟 All Pond Hop rewards unlocked! Equip any Gigi look on your Passport.</div>`
      }
      <div class="pond-rw-grid">
        ${POND_REWARDS.map((r) => {
          const isOk = rw.unlockedIds.includes(r.id);
          return `<div class="pond-rw-item ${isOk ? "on" : ""}">
            <div class="pond-rw-top"><span>${r.icon} <b>${r.title}</b></span><span class="chip ${isOk ? "v" : ""}" style="margin:0">${isOk ? "✔ Unlocked" : r.reqLabel}</span></div>
            <div class="note">${r.perk}</div>
          </div>`;
        }).join("")}
      </div>
    `;
  };

  const renderOverlay = () => {
    if (gameState === "PLAYING") {
      overlay.style.display = "none";
      return;
    }
    overlay.style.display = "flex";
    const rw = computePondRewards(stats);
    if (gameState === "TITLE_MENU") {
      overlay.innerHTML = `
        <div class="pond-modal-box">
          <div style="font-size:2.1rem;line-height:1">🐸🪷</div>
          <h2>Pond Hop: Shift Rush</h2>
          <p class="note" style="margin:0">Collect 🪙 Pond Coins & dodge ⚠ scam traps to level up your <b>Passport Rank</b>, unlock <b>Gigi Hats</b>, and earn your <b>🛡️ Scam-Spotter</b> badge!</p>
          <div class="pond-diff-row" role="group" aria-label="Game speed">
            <button type="button" data-diff="chill" class="${difficulty === "chill" ? "on" : ""}">🌤️ Chill Morning</button>
            <button type="button" data-diff="rush" class="${difficulty === "rush" ? "on" : ""}">⚡ Rush Hour</button>
          </div>
          <p class="note" style="margin:0 0 14px">Best: <b>${rw.stats.best}</b> · Coins: <b>${rw.stats.coins}</b> · XP: <b>${rw.stats.xp}</b> · Rewards: <b>${rw.unlocked.length}/${POND_REWARDS.length}</b></p>
          <button type="button" class="btn sun" id="pg-start">Start Hopping</button>
        </div>
      `;
      overlay.querySelectorAll("[data-diff]").forEach((btn) => {
        btn.onclick = () => {
          difficulty = btn.dataset.diff;
          renderOverlay();
        };
      });
      overlay.querySelector("#pg-start").onclick = startRun;
    } else if (gameState === "PAUSED") {
      overlay.innerHTML = `
        <div class="pond-modal-box">
          <h2>Paused 🐸</h2>
          <p class="note">Take a sip of water — Gigi is resting on the lily pad.</p>
          <p style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:14px">
            <button type="button" class="btn sun" id="pg-resume">Resume</button>
            <button type="button" class="btn alt" id="pg-restart">Restart</button>
          </p>
        </div>
      `;
      overlay.querySelector("#pg-resume").onclick = togglePause;
      overlay.querySelector("#pg-restart").onclick = startRun;
    } else if (gameState === "GAME_OVER") {
      const xpEarned = Math.max(5, Math.min(60, Math.round(score / 15) + Math.floor(coinsCaught / 3)));
      const prevBest = Number(bestEl.textContent || 0);
      const isRecord = score > 0 && score >= prevBest;
      const newUnlocks = rw.unlocked.slice(lastUnlockedCount);
      overlay.innerHTML = `
        <div class="pond-modal-box">
          <div style="font-size:2rem;line-height:1">${isRecord ? "🏆🎉" : "🐸✨"}</div>
          <h2>${isRecord ? "New Pond Record!" : "Shift Complete!"}</h2>
          <p style="margin:6px 0 8px;font-size:1.05rem">
            Score: <b>${score}</b> · 🪙 +<b>${coinsCaught}</b> Coins · Streak: <b>${bestRunStreak}</b>
          </p>
          <p class="note" style="margin:0 0 10px">+<b>${xpEarned} Pond XP</b> added · Banked Coins: <b>${rw.stats.coins}</b></p>
          ${
            newUnlocks.length
              ? `<div class="pond-unlock-toast">🎉 <b>Unlocked:</b> ${newUnlocks.map((u) => `${u.icon} ${u.title}`).join(", ")}! Check your Passport.</div>`
              : rw.next
                ? `<p class="note" style="margin:0 0 12px">Next reward: <b>${rw.next.icon} ${rw.next.title}</b> (${rw.next.current}/${rw.next.target})</p>`
                : ""
          }
          <p style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
            <button type="button" class="btn sun" id="pg-again">Play Again</button>
            <button type="button" class="btn alt" id="pg-menu">Back to Menu</button>
          </p>
        </div>
      `;
      overlay.querySelector("#pg-again").onclick = startRun;
      overlay.querySelector("#pg-menu").onclick = () => {
        gameState = "TITLE_MENU";
        renderOverlay();
        updateHud();
      };
    }
  };

  const hopTo = (lane) => {
    const clamped = Math.max(0, Math.min(2, lane));
    if (clamped !== currentLane) {
      currentLane = clamped;
      hopScale = 1.24;
      hopHeight = 16;
      playFx("hop");
      updateHud();
    }
  };

  const spawnItem = () => {
    const lane = Math.floor(Math.random() * 3);
    const roll = Math.random();
    let type = "coin";
    if (roll < 0.44) type = "coin";
    else if (roll < 0.62) type = "lotus";
    else if (roll < 0.72) type = "toolkit";
    else if (roll < 0.78 && !shield) type = "shield";
    else if (roll < 0.9) type = "storm";
    else type = "scam";

    const baseVy = difficulty === "rush" ? 215 : 160;
    items.push({
      lane,
      y: -28,
      vy: (baseVy + Math.random() * 35) * speedMul,
      type,
      wobble: Math.random() * Math.PI * 2,
    });
  };

  const addSplash = (x, y, color, count = 8) => {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 40 + Math.random() * 90;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        r: 3 + Math.random() * 3,
        color,
        life: 0.45,
      });
    }
  };

  const finishRun = () => {
    gameState = "GAME_OVER";
    const beforeUnlockCount = computePondRewards(stats).unlocked.length;
    lastUnlockedCount = beforeUnlockCount;
    const xpEarned = Math.max(5, Math.min(60, Math.round(score / 15) + Math.floor(coinsCaught / 3)));
    const nextStats = {
      best: Math.max(Number(bestEl.textContent || 0), score),
      plays: Number(stats?.plays || 0) + 1,
      xp: Number(stats?.xp || 0) + xpEarned,
      coins: Number(stats?.coins || 0) + coinsCaught,
      lastScore: score,
      hat: stats?.hat || "",
    };
    const afterRw = computePondRewards(nextStats);
    const newlyUnlocked = afterRw.unlocked.slice(beforeUnlockCount);
    if (!nextStats.hat && afterRw.equippedHat) nextStats.hat = afterRw.equippedHat;
    bestEl.textContent = String(nextStats.best);
    if (stats) Object.assign(stats, nextStats);
    if (typeof onSaveStats === "function") onSaveStats(nextStats);
    if (typeof onDone === "function") {
      onDone({
        score,
        coinsCaught,
        totalCoins: nextStats.coins,
        bestRunStreak,
        xpEarned,
        newlyUnlocked,
        isNewBest: score >= nextStats.best && score > 0,
      });
    }
    updateHud();
    renderRewardsBox();
    renderOverlay();
  };

  function startRun() {
    score = 0;
    coinsCaught = 0;
    streak = 0;
    bestRunStreak = 0;
    lives = 3;
    shield = false;
    feverTicks = 0;
    currentLane = 1;
    frogX = 0.5;
    hopScale = 1;
    hopHeight = 0;
    speedMul = difficulty === "rush" ? 1.15 : 1;
    items = [];
    particles = [];
    floats = [];
    spawnTimer = 0.2;
    gameState = "PLAYING";
    lastTs = performance.now();
    updateHud();
    renderOverlay();
  }

  function togglePause() {
    if (gameState === "PLAYING") gameState = "PAUSED";
    else if (gameState === "PAUSED") {
      gameState = "PLAYING";
      lastTs = performance.now();
    }
    updateHud();
    renderOverlay();
  }

  const drawPad = (x, y, r, isDark, active) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgba(18, 56, 20, 0.35)";
    ctx.beginPath();
    ctx.ellipse(0, 5, r, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = active ? "#8DF044" : isDark ? "#388524" : "#64C22C";
    ctx.strokeStyle = "#152C14";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.4, 0, 0.25, Math.PI * 2 - 0.15);
    ctx.lineTo(r * 0.25, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(232, 255, 194, 0.5)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, 0);
    ctx.lineTo(r * 0.15, 0);
    ctx.moveTo(-r * 0.35, -r * 0.16);
    ctx.lineTo(r * 0.1, -r * 0.02);
    ctx.stroke();
    ctx.restore();
  };

  const drawFrog = (x, y) => {
    ctx.save();
    ctx.translate(x, y - hopHeight);
    ctx.scale(hopScale, 2 - hopScale);

    if (shield) {
      ctx.strokeStyle = "#7CE8FF";
      ctx.fillStyle = "rgba(124, 232, 255, 0.22)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -10, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Body + face (cute Gigi silhouette)
    ctx.fillStyle = "#7AD62E";
    ctx.strokeStyle = "#152C14";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, -6, 22, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eyes
    [-11, 11].forEach((ex) => {
      ctx.fillStyle = "#7AD62E";
      ctx.beginPath();
      ctx.arc(ex, -21, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(ex, -21, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#152C14";
      ctx.beginPath();
      ctx.arc(ex + 0.8, -21, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Coral cheeks + smile
    ctx.fillStyle = "#FF8B7D";
    ctx.beginPath();
    ctx.ellipse(-13, -7, 4.2, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(13, -7, 4.2, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#152C14";
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(0, -8, 7, 0.2, Math.PI - 0.2);
    ctx.stroke();

    // Sprout leaf
    ctx.fillStyle = "#4AB838";
    ctx.beginPath();
    ctx.ellipse(9, -30, 8, 4.2, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  const drawItem = (it, x, y) => {
    ctx.save();
    ctx.translate(x, y);
    if (it.type === "coin") {
      ctx.fillStyle = "#F6C453";
      ctx.strokeStyle = "#152C14";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#152C14";
      ctx.font = "800 15px Plus Jakarta Sans, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("₱", 0, 1);
    } else if (it.type === "lotus") {
      ctx.strokeStyle = "#152C14";
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      // Green sepals
      ctx.fillStyle = "#54B835";
      ctx.beginPath();
      ctx.moveTo(-15, 7);
      ctx.quadraticCurveTo(0, 1, 15, 7);
      ctx.quadraticCurveTo(0, 10, -15, 7);
      ctx.fill();
      ctx.stroke();
      // Back & side pointed pink lotus petals
      ctx.fillStyle = "#FF86AC";
      ctx.beginPath();
      ctx.moveTo(-19, 3);
      ctx.quadraticCurveTo(-21, -8, -11, -13);
      ctx.quadraticCurveTo(-6, -4, -5, 5);
      ctx.moveTo(19, 3);
      ctx.quadraticCurveTo(21, -8, 11, -13);
      ctx.quadraticCurveTo(6, -4, 5, 5);
      ctx.moveTo(-7, 2);
      ctx.quadraticCurveTo(-5, -15, 0, -19);
      ctx.quadraticCurveTo(5, -15, 7, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Golden stamen center
      ctx.fillStyle = "#FFD94A";
      ctx.beginPath();
      ctx.arc(0, -6, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Front cupped lotus petals
      ctx.fillStyle = "#FFC8DA";
      ctx.beginPath();
      ctx.moveTo(-11, 6);
      ctx.quadraticCurveTo(-11, -5, -4, -9);
      ctx.quadraticCurveTo(0, -3, 0, 6);
      ctx.moveTo(11, 6);
      ctx.quadraticCurveTo(11, -5, 4, -9);
      ctx.quadraticCurveTo(0, -3, 0, 6);
      ctx.moveTo(-4.5, 6.5);
      ctx.quadraticCurveTo(0, -6, 4.5, 6.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (it.type === "toolkit") {
      ctx.fillStyle = "#58CC02";
      ctx.strokeStyle = "#152C14";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-16, -14, 32, 28, 8);
      ctx.fill();
      ctx.stroke();
      ctx.font = "16px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🎒", 0, 1);
    } else if (it.type === "shield") {
      ctx.fillStyle = "#7CE8FF";
      ctx.strokeStyle = "#152C14";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = "16px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🛡️", 0, 1);
    } else if (it.type === "storm") {
      ctx.fillStyle = "#4B5563";
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-18, -14, 36, 28, 10);
      ctx.fill();
      ctx.stroke();
      ctx.font = "17px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("⚡", 0, 1);
    } else {
      ctx.fillStyle = "#DC2626";
      ctx.strokeStyle = "#152C14";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -17);
      ctx.lineTo(18, 14);
      ctx.lineTo(-18, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 16px Plus Jakarta Sans, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("!", 0, 4);
    }
    ctx.restore();
  };

  const loop = (ts) => {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    const rect = canvas.getBoundingClientRect();
    const w = rect.width || 600;
    const h = rect.height || 400;
    const isDark = document.documentElement.dataset.theme === "dark";

    if (gameState === "PLAYING") {
      speedMul = (difficulty === "rush" ? 1.15 : 1) + Math.min(0.85, score / 900);
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnItem();
        spawnTimer = Math.max(0.38, (difficulty === "rush" ? 0.72 : 0.92) / Math.sqrt(speedMul));
      }

      if (feverTicks > 0) {
        feverTicks = Math.max(0, feverTicks - dt);
        if (feverTicks === 0) updateHud();
      }

      const targetNorm = 0.2 + currentLane * 0.3;
      frogX += (targetNorm - frogX) * Math.min(1, dt * 16);
      hopScale += (1 - hopScale) * Math.min(1, dt * 12);
      hopHeight = Math.max(0, hopHeight - dt * 80);

      const frogPx = frogX * w;
      const frogPy = h - 62;

      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += it.vy * dt;
        it.wobble += dt * 4;
        const ix = laneCenterX(it.lane, w) + Math.sin(it.wobble) * 5;

        if (Math.abs(it.y - (frogPy - 8)) < 30 && Math.abs(ix - frogPx) < 38) {
          items.splice(i, 1);
          const mul = feverTicks > 0 ? 2 : 1;
          if (it.type === "coin" || it.type === "lotus" || it.type === "toolkit") {
            const pts = (it.type === "coin" ? 10 : it.type === "lotus" ? 25 : 30) * mul;
            score += pts;
            coinsCaught += 1;
            streak += 1;
            bestRunStreak = Math.max(bestRunStreak, streak);
            if (streak > 0 && streak % 5 === 0) feverTicks = 6;
            playFx(it.type === "coin" ? "coin" : "lotus");
            addSplash(ix, frogPy - 12, it.type === "lotus" ? "#FF9EC4" : "#F6C453", 9);
            floats.push({ x: ix, y: frogPy - 30, txt: `+${pts}${mul > 1 ? " 🔥" : ""}`, color: "#FFF7B2", life: 0.75 });
          } else if (it.type === "shield") {
            shield = true;
            playFx("shield");
            addSplash(ix, frogPy - 12, "#7CE8FF", 10);
            floats.push({ x: ix, y: frogPy - 30, txt: "🛡️ Shield!", color: "#9EEFFF", life: 0.8 });
          } else {
            if (shield) {
              shield = false;
              playFx("shield");
              addSplash(ix, frogPy - 12, "#7CE8FF", 12);
              floats.push({ x: ix, y: frogPy - 30, txt: "Blocked! 🛡️", color: "#9EEFFF", life: 0.85 });
            } else {
              lives -= 1;
              streak = 0;
              feverTicks = 0;
              playFx("hit");
              addSplash(ix, frogPy - 12, "#EF4444", 12);
              floats.push({ x: ix, y: frogPy - 30, txt: "Careful! -1 ❤️", color: "#FCA5A5", life: 0.9 });
              if (lives <= 0) {
                finishRun();
                break;
              }
            }
          }
          updateHud();
        } else if (it.y > h + 40) {
          items.splice(i, 1);
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = floats.length - 1; i >= 0; i--) {
        const f = floats[i];
        f.y -= 36 * dt;
        f.life -= dt;
        if (f.life <= 0) floats.splice(i, 1);
      }
    }

    // Draw pond background lanes & ripples
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = isDark ? "rgba(158, 239, 255, 0.14)" : "rgba(255, 255, 255, 0.24)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 10]);
    [0.35, 0.65].forEach((r) => {
      ctx.beginPath();
      ctx.moveTo(w * r, 0);
      ctx.lineTo(w * r, h);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    const padY = h - 54;
    for (let l = 0; l < 3; l++) {
      drawPad(laneCenterX(l, w), padY, 42, isDark, l === currentLane);
    }

    items.forEach((it) => {
      const ix = laneCenterX(it.lane, w) + Math.sin(it.wobble) * 5;
      drawItem(it, ix, it.y);
    });

    drawFrog(frogX * w, padY - 6);

    particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life * 2);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    });

    floats.forEach((f) => {
      ctx.globalAlpha = Math.max(0, f.life * 1.4);
      ctx.font = "800 16px Plus Jakarta Sans, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "#152C14";
      ctx.lineWidth = 3.5;
      ctx.strokeText(f.txt, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.txt, f.x, f.y);
      ctx.globalAlpha = 1;
    });

    rafId = requestAnimationFrame(loop);
  };

  const onKey = (e) => {
    if (!document.body.contains(container)) return;
    if (gameState !== "PLAYING" && gameState !== "PAUSED") return;
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      e.preventDefault();
      if (gameState === "PLAYING") hopTo(currentLane - 1);
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      e.preventDefault();
      if (gameState === "PLAYING") hopTo(currentLane + 1);
    } else if (e.key === "1" || e.key === "2" || e.key === "3") {
      if (gameState === "PLAYING") hopTo(Number(e.key) - 1);
    } else if (e.key === "p" || e.key === "P" || e.key === "Escape") {
      togglePause();
    }
  };

  const laneFromClientX = (clientX) => {
    const rect = canvas.getBoundingClientRect();
    const rel = (clientX - rect.left) / (rect.width || 1);
    return rel < 0.35 ? 0 : rel > 0.65 ? 2 : 1;
  };

  let touchStartX = null;
  let lastPointerX = null;
  canvas.style.touchAction = "none";

  const onTouchStart = (e) => {
    if (gameState !== "PLAYING" || !e.touches?.[0]) return;
    e.preventDefault();
    touchStartX = e.touches[0].clientX;
    hopTo(laneFromClientX(touchStartX));
  };

  const onTouchMove = (e) => {
    if (gameState !== "PLAYING" || !e.touches?.[0]) return;
    e.preventDefault();
    const x = e.touches[0].clientX;
    if (touchStartX != null && Math.abs(x - touchStartX) > 34) {
      hopTo(currentLane + (x > touchStartX ? 1 : -1));
      touchStartX = x;
    } else {
      hopTo(laneFromClientX(x));
    }
  };

  const onTouchEnd = () => {
    touchStartX = null;
  };

  const onPointerDown = (e) => {
    if (gameState !== "PLAYING") return;
    lastPointerX = e.clientX;
    hopTo(laneFromClientX(e.clientX));
  };

  const onPointerMove = (e) => {
    if (gameState !== "PLAYING") return;
    if (e.pointerType === "touch") {
      hopTo(laneFromClientX(e.clientX));
      return;
    }
    if (lastPointerX != null && Math.abs(e.clientX - lastPointerX) < 6) return;
    lastPointerX = e.clientX;
    hopTo(laneFromClientX(e.clientX));
  };

  canvas.addEventListener("touchstart", onTouchStart, { passive: false });
  canvas.addEventListener("touchmove", onTouchMove, { passive: false });
  canvas.addEventListener("touchend", onTouchEnd);
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);

  laneBtns.forEach((b) => {
    b.onclick = () => {
      if (gameState === "PLAYING") hopTo(Number(b.dataset.lane));
    };
  });

  muteBtn.onclick = () => {
    muted = !muted;
    muteBtn.textContent = muted ? "🔇 Muted" : "🔊 Sound";
  };
  pauseBtn.onclick = togglePause;

  window.addEventListener("keydown", onKey);
  window.addEventListener("resize", resize);
  resize();
  updateHud();
  renderRewardsBox();
  renderOverlay();
  lastTs = performance.now();
  rafId = requestAnimationFrame(loop);

  activeCleanup = () => {
    if (rafId) cancelAnimationFrame(rafId);
    canvas.removeEventListener("touchstart", onTouchStart);
    canvas.removeEventListener("touchmove", onTouchMove);
    canvas.removeEventListener("touchend", onTouchEnd);
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("resize", resize);
    try { audioCtx?.close(); } catch {}
  };
}
