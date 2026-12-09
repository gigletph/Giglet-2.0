// Pond Hop: Shift Rush — Interactive 2D Student Mini-Game for Giglet (Dino-inspired crisp leaping + calming kalimba music)
import { POND_REWARDS, computePondRewards } from "./logic.js";

let activeCleanup = null;

export function destroyPondGame() {
  if (typeof activeCleanup === "function") {
    activeCleanup();
    activeCleanup = null;
  }
}

export function mountPondGame(container, { stats, xpMultiplier = 1, onSaveStats, onDone, onEquipHat, onOpenPassport } = {}) {
  destroyPondGame();
  if (!container) return;

  let gameState = "TITLE_MENU"; // TITLE_MENU | PLAYING | PAUSED | GAME_OVER
  let difficulty = "chill"; // chill | rush
  let muted = false;
  let musicOn = true;
  let score = 0;
  let coinsCaught = 0;
  let streak = 0;
  let bestRunStreak = 0;
  let lives = 3;
  let shield = false;
  let feverTicks = 0;
  let currentLane = 1;
  let frogX = 0.5;
  let jumpProgress = 1; // 0..1 parabolic arc progress (1 = landed)
  let landSquash = 0; // landing bounce squash timer
  let blinkTimer = 3.2;
  let blinkClose = 0;
  let speedMul = 1;
  let bgScroll = 0;
  let items = [];
  let particles = [];
  let ripples = [];
  let floats = [];
  let spawnTimer = 0;
  let lastTs = 0;
  let rafId = null;
  let audioCtx = null;
  let musicTimer = null;
  let musicStep = 0;

  const mult = Math.max(1, Number(xpMultiplier) || 1);
  const bestScore = Number(stats?.best || 0);
  let lastUnlockedCount = computePondRewards(stats).unlocked.length;

  const ensureAudio = () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  };

  // Calming studio pentatonic kalimba/marimba loop (C5, D5, E5, G5, A5) + gentle warm chord pad
  const MELODY_HZ = [523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 880.0, 783.99, 523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 392.0];
  const BASS_HZ = [130.81, 130.81, 174.61, 196.0];

  const playCalmingStep = () => {
    if (muted || !musicOn || gameState !== "PLAYING") return;
    try {
      const ac = ensureAudio();
      if (!ac) return;
      const now = ac.currentTime;
      const noteFreq = MELODY_HZ[musicStep % MELODY_HZ.length];

      // Gentle marimba/kalimba pluck
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(noteFreq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.042, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.55);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.58);

      // Soft harmonic overtone + calm low bass pad every 4 notes
      if (musicStep % 4 === 0) {
        const bassFreq = BASS_HZ[Math.floor(musicStep / 4) % BASS_HZ.length];
        const bOsc = ac.createOscillator();
        const bGain = ac.createGain();
        bOsc.type = "triangle";
        bOsc.frequency.setValueAtTime(bassFreq, now);
        bGain.gain.setValueAtTime(0.001, now);
        bGain.gain.linearRampToValueAtTime(0.028, now + 0.14);
        bGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.5);
        bOsc.connect(bGain);
        bGain.connect(ac.destination);
        bOsc.start(now);
        bOsc.stop(now + 1.55);
      }
      musicStep += 1;
    } catch {}
  };

  const syncMusicLoop = () => {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
    if (!muted && musicOn && gameState === "PLAYING") {
      playCalmingStep();
      musicTimer = setInterval(playCalmingStep, 430);
    }
  };

  const playFx = (kind) => {
    if (muted) return;
    try {
      const ac = ensureAudio();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.connect(gain);
      gain.connect(ac.destination);
      if (kind === "hop") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(590, now + 0.09);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (kind === "coin") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(740, now);
        osc.frequency.setValueAtTime(988, now + 0.06);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.17);
      } else if (kind === "lotus") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(523, now);
        osc.frequency.setValueAtTime(659, now + 0.06);
        osc.frequency.setValueAtTime(784, now + 0.12);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (kind === "hit") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(105, now + 0.18);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.21);
      } else if (kind === "shield") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(460, now);
        osc.frequency.exponentialRampToValueAtTime(980, now + 0.18);
        gain.gain.setValueAtTime(0.09, now);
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
          ${mult > 1 ? `<span class="plus-badge" style="margin:0">⚡ ${mult}× VIP XP</span>` : ""}
          <span id="pg-fever" class="chip sun" style="display:none;margin:0">☀️ 2× FEVER!</span>
        </div>
        <div class="pond-hud-actions">
          <button type="button" class="btn sm alt" id="pg-music" aria-label="Toggle calming background music">🎵 Music: On</button>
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
        <button type="button" class="pond-lane-btn on" data-lane="1">🪷 Leap Center (Space)</button>
        <button type="button" class="pond-lane-btn" data-lane="2">Right Pad ➡</button>
      </div>
      <p class="note" style="margin:10px 0 0;text-align:center">
        <b>Dino-Style Simple Controls:</b> Tap any lilypad, press <b>← →</b> or <b>Space / ↑</b> to leap! Catch 🪙 coins &amp; 🪷 lilies to level up your <b>Resume Passport Rank</b> and unlock <b>Gigi Hats</b>.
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
  const musicBtn = container.querySelector("#pg-music");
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
    livesEl.textContent = (lives > 0 ? "❤️".repeat(lives) : "💔") + (shield ? " 🛡️" : "");
    feverEl.style.display = feverTicks > 0 ? "inline-flex" : "none";
    laneBtns.forEach((b, idx) => b.classList.toggle("on", idx === currentLane));
    pauseBtn.style.display = gameState === "PLAYING" || gameState === "PAUSED" ? "inline-flex" : "none";
    pauseBtn.textContent = gameState === "PAUSED" ? "Resume" : "Pause";
    musicBtn.textContent = !muted && musicOn ? "🎵 Music: On" : "🎵 Music: Off";
  };

  const rewardsBox = container.querySelector("#pg-rewards-box");
  const renderRewardsBox = () => {
    if (!rewardsBox) return;
    const rw = computePondRewards(stats);
    rewardsBox.innerHTML = `
      <div class="pond-rw-head">
        <div>
          <b>🎁 Real Passport &amp; Profile Perks from Pond Hop</b>
          <div class="note">Every run grows your <b>Passport Rank</b> (visible to South Cotabato employers!), unlocks <b>Gigi Hats</b> you can equip right below, and activates your <b>🛡️ Scam-Spotter Ready</b> badge.</div>
        </div>
        <span class="chip sun">🪙 ${rw.stats.coins} Banked Coins · 🏆 ${rw.unlocked.length}/${POND_REWARDS.length} Unlocked</span>
      </div>
      ${
        rw.next
          ? `<div class="pond-rw-next">
              <div class="xp-head"><span>Next Milestone: <b>${rw.next.icon} ${rw.next.title}</b> (${rw.next.reqLabel})</span><span>${rw.next.current}/${rw.next.target}</span></div>
              <div class="xp-bar"><i class="xp-fill" style="width:${rw.next.pct}%"></i></div>
            </div>`
          : `<div class="chip v" style="margin-top:8px">🌟 All Pond Hop rewards unlocked! Equip any Gigi look below or view them on your Passport.</div>`
      }
      <div class="pond-rw-grid">
        ${POND_REWARDS.map((r) => {
          const isOk = rw.unlockedIds.includes(r.id);
          const isEquipped = stats?.hat === r.hat;
          return `<div class="pond-rw-item ${isOk ? "on" : ""}">
            <div class="pond-rw-top"><span>${r.icon} <b>${r.title}</b></span><span class="chip ${isOk ? "v" : ""}" style="margin:0">${isOk ? "✔ Unlocked" : r.reqLabel}</span></div>
            <div class="note">${r.perk}</div>
            ${isOk && r.hat && typeof onEquipHat === "function" ? `<p style="margin:8px 0 0"><button type="button" class="btn sm ${isEquipped ? "sun" : "alt"}" data-equip-hat="${r.hat}">${isEquipped ? "✔ Equipped on Gigi" : "Equip Look"}</button></p>` : ""}
          </div>`;
        }).join("")}
      </div>
    `;
    rewardsBox.querySelectorAll("[data-equip-hat]").forEach((btn) => {
      btn.onclick = () => {
        if (typeof onEquipHat === "function") onEquipHat(btn.dataset.equipHat);
      };
    });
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
          <div style="font-size:2.2rem;line-height:1">🐸🪷</div>
          <h2>Pond Hop: Shift Rush</h2>
          <p class="note" style="margin:0">Relax with gentle pond chimes, leap across lilypads like the classic Dino runner, and unlock <b>Passport XP</b> &amp; <b>Gigi Hats</b>!</p>
          <div class="pond-diff-row" role="group" aria-label="Game speed">
            <button type="button" data-diff="chill" class="${difficulty === "chill" ? "on" : ""}">🌤️ Chill Morning</button>
            <button type="button" data-diff="rush" class="${difficulty === "rush" ? "on" : ""}">⚡ Rush Hour</button>
          </div>
          <p class="note" style="margin:0 0 14px">Best: <b>${rw.stats.best}</b> · Coins: <b>${rw.stats.coins}</b> · XP: <b>${rw.stats.xp}</b>${mult > 1 ? ` · <b>${mult}× VIP Boost</b>` : ""}</p>
          <button type="button" class="btn sun" id="pg-start">Start Hopping 🎵</button>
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
          <p class="note">Take a sip of water — Gigi is resting on her lilypad.</p>
          <p style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:14px">
            <button type="button" class="btn sun" id="pg-resume">Resume</button>
            <button type="button" class="btn alt" id="pg-restart">Restart</button>
          </p>
        </div>
      `;
      overlay.querySelector("#pg-resume").onclick = togglePause;
      overlay.querySelector("#pg-restart").onclick = startRun;
    } else if (gameState === "GAME_OVER") {
      const baseXp = Math.max(5, Math.min(60, Math.round(score / 15) + Math.floor(coinsCaught / 3)));
      const xpEarned = Math.round(baseXp * mult);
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
          <p class="note" style="margin:0 0 10px">+<b>${xpEarned} Pond XP</b>${mult > 1 ? ` (${mult}× tier bonus!)` : ""} · Total Banked: <b>${rw.stats.coins}</b> 🪙</p>
          ${
            newUnlocks.length
              ? `<div class="pond-unlock-toast">🎉 <b>New Milestone Unlocked:</b> ${newUnlocks.map((u) => `${u.icon} ${u.title}`).join(", ")}!</div>`
              : rw.next
                ? `<p class="note" style="margin:0 0 12px">Next reward: <b>${rw.next.icon} ${rw.next.title}</b> (${rw.next.current}/${rw.next.target})</p>`
                : ""
          }
          <p style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
            <button type="button" class="btn sun" id="pg-again">Hop Again</button>
            ${typeof onOpenPassport === "function" ? `<button type="button" class="btn alt" id="pg-pass">View Passport Rewards →</button>` : ""}
            <button type="button" class="btn alt" id="pg-menu">Menu</button>
          </p>
        </div>
      `;
      overlay.querySelector("#pg-again").onclick = startRun;
      overlay.querySelector("#pg-pass")?.addEventListener("click", () => onOpenPassport());
      overlay.querySelector("#pg-menu").onclick = () => {
        gameState = "TITLE_MENU";
        syncMusicLoop();
        renderOverlay();
        updateHud();
      };
    }
  };

  const triggerJump = (lane, boost = false) => {
    const clamped = Math.max(0, Math.min(2, lane));
    if (clamped !== currentLane || boost || jumpProgress >= 0.85) {
      currentLane = clamped;
      jumpProgress = 0;
      const w = canvas.getBoundingClientRect().width || 600;
      const h = canvas.getBoundingClientRect().height || 400;
      ripples.push({ x: laneCenterX(currentLane, w), y: h - 54, r: 16, maxR: 62, life: 0.55 });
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

    const baseVy = difficulty === "rush" ? 218 : 162;
    items.push({
      lane,
      y: -28,
      vy: (baseVy + Math.random() * 36) * speedMul,
      type,
      wobble: Math.random() * Math.PI * 2,
    });
  };

  const addSplash = (x, y, color, count = 8) => {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 45 + Math.random() * 95;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 24,
        r: 3 + Math.random() * 3.2,
        color,
        life: 0.48,
      });
    }
  };

  const finishRun = () => {
    gameState = "GAME_OVER";
    syncMusicLoop();
    const beforeUnlockCount = computePondRewards(stats).unlocked.length;
    lastUnlockedCount = beforeUnlockCount;
    const baseXp = Math.max(5, Math.min(60, Math.round(score / 15) + Math.floor(coinsCaught / 3)));
    const xpEarned = Math.round(baseXp * mult);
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
        coinsEarned: coinsCaught,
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
    jumpProgress = 1;
    landSquash = 0;
    speedMul = difficulty === "rush" ? 1.15 : 1;
    items = [];
    particles = [];
    ripples = [];
    floats = [];
    spawnTimer = 0.2;
    gameState = "PLAYING";
    lastTs = performance.now();
    syncMusicLoop();
    updateHud();
    renderOverlay();
  }

  function togglePause() {
    if (gameState === "PLAYING") gameState = "PAUSED";
    else if (gameState === "PAUSED") {
      gameState = "PLAYING";
      lastTs = performance.now();
    }
    syncMusicLoop();
    updateHud();
    renderOverlay();
  }

  const drawScenery = (w, h, isDark) => {
    // Distant sky haze + rolling hills + drifting Dino-inspired clouds + sparkling water waves
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    if (isDark) {
      skyGrad.addColorStop(0, "#0D2430");
      skyGrad.addColorStop(0.32, "#133C42");
      skyGrad.addColorStop(1, "#0D354C");
    } else {
      skyGrad.addColorStop(0, "#B9EEFF");
      skyGrad.addColorStop(0.28, "#77D7FB");
      skyGrad.addColorStop(1, "#1D8FD2");
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Drifting clouds (top horizon)
    ctx.fillStyle = isDark ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.72)";
    [0.18, 0.54, 0.85].forEach((offset, idx) => {
      const cx = ((w * offset - bgScroll * (18 + idx * 5)) % (w + 120) + (w + 120)) % (w + 120) - 60;
      const cy = 26 + (idx % 2) * 18;
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.arc(cx + 14, cy - 4, 17, 0, Math.PI * 2);
      ctx.arc(cx + 28, cy, 13, 0, Math.PI * 2);
      ctx.fill();
    });

    // Sun with soft glow (day) or moon (night)
    {
      const sx = w * 0.82, sy = 34;
      const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 46);
      glow.addColorStop(0, isDark ? "rgba(235,240,255,0.55)" : "rgba(255,244,170,0.95)");
      glow.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(sx - 50, sy - 50, 100, 100);
      ctx.fillStyle = isDark ? "#EEF2FF" : "#FFE36B";
      ctx.beginPath();
      ctx.arc(sx, sy, 15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dragonflies drifting over the pond
    for (let i = 0; i < 3; i++) {
      const dx = ((w * (0.15 + i * 0.35) + bgScroll * 40 * (1 + i * 0.2)) % (w + 60)) - 30;
      const dy = 118 + i * 22 + Math.sin(bgScroll * 3 + i * 2) * 6;
      ctx.strokeStyle = isDark ? "#9EEFFF" : "#E2458A";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dx - 7, dy);
      ctx.lineTo(dx + 7, dy);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      const flap = Math.sin(bgScroll * 30 + i) * 3;
      ctx.beginPath();
      ctx.ellipse(dx - 2, dy - 3 - flap, 5, 2, -0.3, 0, Math.PI * 2);
      ctx.ellipse(dx + 2, dy - 3 + flap, 5, 2, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant horizon hills
    ctx.fillStyle = isDark ? "#1B522D" : "#67C44B";
    ctx.beginPath();
    ctx.moveTo(0, 86);
    ctx.quadraticCurveTo(w * 0.25, 62, w * 0.5, 84);
    ctx.quadraticCurveTo(w * 0.78, 60, w, 85);
    ctx.lineTo(w, 102);
    ctx.lineTo(0, 102);
    ctx.closePath();
    ctx.fill();

    // Flowing water shimmer bands (gives crisp forward motion feel like Dino runner)
    ctx.strokeStyle = isDark ? "rgba(158, 239, 255, 0.14)" : "rgba(255, 255, 255, 0.28)";
    ctx.lineWidth = 2;
    for (let row = 0; row < 5; row++) {
      const y = ((row * 72 + bgScroll * 95) % (h - 105)) + 100;
      const xStart = (row * 117) % Math.max(80, w - 80);
      ctx.beginPath();
      ctx.moveTo(xStart, y);
      ctx.lineTo(xStart + 38, y);
      ctx.stroke();
    }

    // Cattail reeds on both banks, swaying gently
    for (const side of [0, 1]) {
      for (let i = 0; i < 3; i++) {
        const rx = side ? w - 10 - i * 11 : 10 + i * 11;
        const sway = Math.sin(bgScroll * 2.2 + i + side) * 3;
        ctx.strokeStyle = isDark ? "#2E7A45" : "#3E9A3A";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(rx, h);
        ctx.quadraticCurveTo(rx + sway * 0.4, h - 46 - i * 10, rx + sway, h - 84 - i * 14);
        ctx.stroke();
        ctx.fillStyle = isDark ? "#8A5A33" : "#7A4A22";
        ctx.beginPath();
        ctx.ellipse(rx + sway, h - 90 - i * 14, 3.2, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Lane guides
    ctx.strokeStyle = isDark ? "rgba(158, 239, 255, 0.12)" : "rgba(255, 255, 255, 0.24)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 10]);
    [0.35, 0.65].forEach((r) => {
      ctx.beginPath();
      ctx.moveTo(w * r, 102);
      ctx.lineTo(w * r, h);
      ctx.stroke();
    });
    ctx.setLineDash([]);
  };

  const drawPad = (x, y, r, isDark, active) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgba(18, 56, 20, 0.32)";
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

    // Symmetrical leaf veins
    ctx.strokeStyle = "rgba(232, 255, 194, 0.62)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, 0);
    ctx.lineTo(r * 0.22, 0);
    ctx.moveTo(-r * 0.42, -r * 0.18);
    ctx.lineTo(r * 0.2, -r * 0.02);
    ctx.moveTo(-r * 0.42, r * 0.18);
    ctx.lineTo(r * 0.2, r * 0.02);
    ctx.moveTo(r * 0.05, -r * 0.24);
    ctx.lineTo(r * 0.24, -r * 0.02);
    ctx.stroke();
    ctx.restore();
  };

  const drawFrog = (x, y) => {
    // Parabolic leap arc height + squash-and-stretch on take-off & landing
    const arcY = jumpProgress < 1 ? Math.sin(Math.PI * jumpProgress) * 52 : 0;
    const stretchY = jumpProgress < 1
      ? 1 + Math.sin(Math.PI * jumpProgress) * 0.2
      : landSquash > 0
        ? 1 - (landSquash / 0.18) * 0.18
        : 1;
    const stretchX = 2 - stretchY;

    // Ground drop shadow shrinks during jump apex
    ctx.save();
    ctx.fillStyle = "rgba(18, 44, 18, 0.28)";
    const shadowScale = Math.max(0.45, 1 - arcY / 85);
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 22 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(x, y - arcY);
    ctx.scale(stretchX, stretchY);

    if (shield) {
      ctx.strokeStyle = "#7CE8FF";
      ctx.fillStyle = "rgba(124, 232, 255, 0.22)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -10, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Hind frog legs kicking out during leap!
    const legKick = arcY > 4 ? 7 : 0;
    ctx.fillStyle = "#5CC124";
    ctx.strokeStyle = "#152C14";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(-18, -1 + legKick, 7, 10, 0.45, 0, Math.PI * 2);
    ctx.ellipse(18, -1 + legKick, 7, 10, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute 3D-inspired chubby Gigi body
    ctx.fillStyle = "#7AD62E";
    ctx.strokeStyle = "#152C14";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, -8, 22, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cream belly highlight
    ctx.fillStyle = "#FFFBE0";
    ctx.beginPath();
    ctx.ellipse(0, -3, 13, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glossy eyes (with natural periodic blink)
    [-11, 11].forEach((ex) => {
      ctx.fillStyle = "#7AD62E";
      ctx.beginPath();
      ctx.arc(ex, -23, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (blinkClose > 0) {
        ctx.strokeStyle = "#152C14";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ex, -23, 5, 0.15, Math.PI - 0.15);
        ctx.stroke();
      } else {
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(ex, -23, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#152C14";
        ctx.beginPath();
        ctx.arc(ex + 0.8, -23, 3.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(ex - 0.5, -24.5, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Coral cheeks + cheerful smile
    ctx.fillStyle = "#FF8B7D";
    ctx.beginPath();
    ctx.ellipse(-13, -9, 4.3, 3.1, 0, 0, Math.PI * 2);
    ctx.ellipse(13, -9, 4.3, 3.1, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#152C14";
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(0, -10, 7, 0.2, Math.PI - 0.2);
    ctx.stroke();

    // Equipped Passport hat or default leaf
    const hat = stats?.hat || "";
    if (hat === "crown") {
      ctx.fillStyle = "#F6C453";
      ctx.beginPath();
      ctx.moveTo(-10, -28);
      ctx.lineTo(-12, -39);
      ctx.lineTo(-4, -33);
      ctx.lineTo(0, -42);
      ctx.lineTo(4, -33);
      ctx.lineTo(12, -39);
      ctx.lineTo(10, -28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hat === "cap") {
      ctx.fillStyle = "#2E6A45";
      ctx.beginPath();
      ctx.moveTo(-13, -31);
      ctx.lineTo(0, -37);
      ctx.lineTo(13, -31);
      ctx.lineTo(0, -26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = "#4AB838";
      ctx.beginPath();
      ctx.ellipse(9, -32, 8.5, 4.4, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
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
      ctx.fillStyle = "#54B835";
      ctx.beginPath();
      ctx.moveTo(-15, 7);
      ctx.quadraticCurveTo(0, 1, 15, 7);
      ctx.quadraticCurveTo(0, 10, -15, 7);
      ctx.fill();
      ctx.stroke();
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
      ctx.fillStyle = "#FFD94A";
      ctx.beginPath();
      ctx.arc(0, -6, 4.6, 0, Math.PI * 2);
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

    blinkTimer -= dt;
    if (blinkTimer <= 0) {
      blinkClose = 0.14;
      blinkTimer = 2.8 + Math.random() * 2.5;
    }
    if (blinkClose > 0) blinkClose = Math.max(0, blinkClose - dt);

    if (gameState === "PLAYING") {
      speedMul = (difficulty === "rush" ? 1.15 : 1) + Math.min(0.85, score / 900);
      bgScroll += dt * speedMul;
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

      if (jumpProgress < 1) {
        jumpProgress += dt * 4.4;
        if (jumpProgress >= 1) {
          jumpProgress = 1;
          landSquash = 0.18;
          ripples.push({ x: frogX * w, y: h - 54, r: 18, maxR: 54, life: 0.45 });
        }
      } else if (landSquash > 0) {
        landSquash = Math.max(0, landSquash - dt);
      }

      const frogPx = frogX * w;
      const frogArcOffset = jumpProgress < 1 ? Math.sin(Math.PI * jumpProgress) * 52 : 0;
      const frogPy = h - 62 - frogArcOffset * 0.45;

      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += it.vy * dt;
        it.wobble += dt * 4;
        const ix = laneCenterX(it.lane, w) + Math.sin(it.wobble) * 5;

        if (Math.abs(it.y - (frogPy - 8)) < 32 && Math.abs(ix - frogPx) < 38) {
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
            // Player can also dodge low hazards mid-apex leap!
            if (frogArcOffset > 40) {
              floats.push({ x: ix, y: frogPy - 34, txt: "Clean Leap! +5", color: "#B8FFB0", life: 0.7 });
              score += 5;
            } else if (shield) {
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
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += (rp.maxR - rp.r) * Math.min(1, dt * 6);
        rp.life -= dt;
        if (rp.life <= 0) ripples.splice(i, 1);
      }
      for (let i = floats.length - 1; i >= 0; i--) {
        const f = floats[i];
        f.y -= 36 * dt;
        f.life -= dt;
        if (f.life <= 0) floats.splice(i, 1);
      }
    } else {
      bgScroll += dt * 0.25;
    }

    ctx.clearRect(0, 0, w, h);
    drawScenery(w, h, isDark);

    // Expanding lilypad water ripples
    ripples.forEach((rp) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, rp.life * 1.1);
      ctx.strokeStyle = isDark ? "#7CE8FF" : "#FFFFFF";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.38, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    const padY = h - 54;
    for (let l = 0; l < 3; l++) {
      drawPad(laneCenterX(l, w), padY, 44, isDark, l === currentLane);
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
      if (gameState === "PLAYING") triggerJump(currentLane - 1);
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      e.preventDefault();
      if (gameState === "PLAYING") triggerJump(currentLane + 1);
    } else if (e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
      e.preventDefault();
      if (gameState === "PLAYING") triggerJump(currentLane, true);
    } else if (e.key === "1" || e.key === "2" || e.key === "3") {
      if (gameState === "PLAYING") triggerJump(Number(e.key) - 1);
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
    const targetLane = laneFromClientX(touchStartX);
    triggerJump(targetLane, targetLane === currentLane);
  };

  const onTouchMove = (e) => {
    if (gameState !== "PLAYING" || !e.touches?.[0]) return;
    e.preventDefault();
    const x = e.touches[0].clientX;
    if (touchStartX != null && Math.abs(x - touchStartX) > 34) {
      triggerJump(currentLane + (x > touchStartX ? 1 : -1));
      touchStartX = x;
    } else {
      triggerJump(laneFromClientX(x));
    }
  };

  const onTouchEnd = () => {
    touchStartX = null;
  };

  const onPointerDown = (e) => {
    if (gameState !== "PLAYING") return;
    lastPointerX = e.clientX;
    const targetLane = laneFromClientX(e.clientX);
    triggerJump(targetLane, targetLane === currentLane);
  };

  const onPointerMove = (e) => {
    if (gameState !== "PLAYING") return;
    if (e.pointerType === "touch") {
      triggerJump(laneFromClientX(e.clientX));
      return;
    }
    if (lastPointerX != null && Math.abs(e.clientX - lastPointerX) < 12) return;
    lastPointerX = e.clientX;
    const targetLane = laneFromClientX(e.clientX);
    if (targetLane !== currentLane) triggerJump(targetLane);
  };

  canvas.addEventListener("touchstart", onTouchStart, { passive: false });
  canvas.addEventListener("touchmove", onTouchMove, { passive: false });
  canvas.addEventListener("touchend", onTouchEnd);
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);

  laneBtns.forEach((b) => {
    b.onclick = () => {
      if (gameState === "PLAYING") {
        const l = Number(b.dataset.lane);
        triggerJump(l, l === currentLane);
      }
    };
  });

  musicBtn.onclick = () => {
    musicOn = !musicOn;
    if (musicOn && muted) muted = false;
    syncMusicLoop();
    muteBtn.textContent = muted ? "🔇 Muted" : "🔊 Sound";
    updateHud();
  };

  muteBtn.onclick = () => {
    muted = !muted;
    muteBtn.textContent = muted ? "🔇 Muted" : "🔊 Sound";
    syncMusicLoop();
    updateHud();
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
    if (musicTimer) clearInterval(musicTimer);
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
