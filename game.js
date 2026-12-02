/**
 * G0795 – LUTHIER STROBOSCOPE
 * Phase 3: Final Polish, Professional UI, Save System & QA Completion
 * 2D Browser-based Steampunk Mechanical Platformer
 */

// ============================================================================
// SAVE & PROGRESSION MANAGER (Local Storage Persistence)
// ============================================================================
class SaveManager {
  static STORAGE_KEY = 'g0795_luthier_save';

  static getDefaultData() {
    return {
      highScore: 0,
      unlockedLevels: [1],
      levelsCompleted: [],
      bestNotesPerLevel: { 1: 0, 2: 0, 3: 0 },
      totalNotesCollected: 0,
      soundEnabled: true
    };
  }

  static load() {
    try {
      const raw = localStorage.getItem(SaveManager.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const bestNotes = parsed.bestNotesPerLevel && typeof parsed.bestNotesPerLevel === 'object'
          ? {
              1: Number(parsed.bestNotesPerLevel[1]) || 0,
              2: Number(parsed.bestNotesPerLevel[2]) || 0,
              3: Number(parsed.bestNotesPerLevel[3]) || 0
            }
          : { 1: 0, 2: 0, 3: 0 };
        const computedTotal = Math.min(39, bestNotes[1] + bestNotes[2] + bestNotes[3]);
        return {
          highScore: typeof parsed.highScore === 'number' ? parsed.highScore : 0,
          unlockedLevels: Array.isArray(parsed.unlockedLevels) && parsed.unlockedLevels.length > 0 ? parsed.unlockedLevels : [1],
          levelsCompleted: Array.isArray(parsed.levelsCompleted) ? parsed.levelsCompleted : [],
          bestNotesPerLevel: bestNotes,
          totalNotesCollected: Math.max(computedTotal, Math.min(39, typeof parsed.totalNotesCollected === 'number' ? parsed.totalNotesCollected : 0)),
          soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true
        };
      }
    } catch (e) {
      console.warn('Could not read save data from localStorage, using defaults:', e);
    }
    return SaveManager.getDefaultData();
  }

  static save(data) {
    try {
      localStorage.setItem(SaveManager.STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.warn('Could not save data to localStorage:', e);
    }
  }

  static unlockLevel(saveData, levelNum) {
    if (!saveData.unlockedLevels.includes(levelNum)) {
      saveData.unlockedLevels.push(levelNum);
      saveData.unlockedLevels.sort((a, b) => a - b);
      SaveManager.save(saveData);
    }
  }

  static recordLevelCompletion(saveData, levelNum, score, notesCount) {
    if (!saveData.levelsCompleted.includes(levelNum)) {
      saveData.levelsCompleted.push(levelNum);
    }
    if (!saveData.bestNotesPerLevel) {
      saveData.bestNotesPerLevel = { 1: 0, 2: 0, 3: 0 };
    }
    const maxNotesForLevel = levelNum === 1 ? 10 : (levelNum === 2 ? 13 : 16);
    const clampedNotes = Math.min(maxNotesForLevel, notesCount);
    if (clampedNotes > (saveData.bestNotesPerLevel[levelNum] || 0)) {
      saveData.bestNotesPerLevel[levelNum] = clampedNotes;
    }
    saveData.totalNotesCollected = Math.min(
      39,
      (saveData.bestNotesPerLevel[1] || 0) +
      (saveData.bestNotesPerLevel[2] || 0) +
      (saveData.bestNotesPerLevel[3] || 0)
    );
    if (score > saveData.highScore) {
      saveData.highScore = score;
    }
    if (levelNum < 3) {
      SaveManager.unlockLevel(saveData, levelNum + 1);
    }
    SaveManager.save(saveData);
  }
}

// ============================================================================
// AUDIO SYSTEM (Procedural Web Audio API Synthesizer - Zero External Assets)
// ============================================================================
class SoundController {
  constructor(initialEnabled = true) {
    this.ctx = null;
    this.enabled = initialEnabled;
    this.initialized = false;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.initialized = true;
      }
    } catch (e) {
      console.warn('AudioContext not supported or blocked:', e);
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.init();
    }
    return this.enabled;
  }

  playJump() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.16);

    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.18);
  }

  playLand() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);

    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.12);
  }

  playDash() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, t);
    osc.frequency.exponentialRampToValueAtTime(700, t + 0.15);

    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.16);
  }

  playCollectNote(noteIndex = 0) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25];
    const freq = scale[noteIndex % scale.length];

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.5, t + 0.25);

    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.28);
  }

  playStroboscopeActivate() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    // Harmonic hum
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(440, t);
    osc1.frequency.exponentialRampToValueAtTime(880, t + 0.35);
    gain1.gain.setValueAtTime(0.25, t);
    gain1.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    osc1.connect(gain1);
    gain1.connect(this.ctx.destination);
    osc1.start(t);
    osc1.stop(t + 0.4);

    // Mechanical ratchet click
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(320, t);
    osc2.frequency.exponentialRampToValueAtTime(140, t + 0.2);
    gain2.gain.setValueAtTime(0.15, t);
    gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc2.connect(gain2);
    gain2.connect(this.ctx.destination);
    osc2.start(t);
    osc2.stop(t + 0.2);
  }

  playStroboscopeExpire() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(500, t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.25);
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  playCheckpoint() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const notes = [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      const t = this.ctx.currentTime + idx * 0.08;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.35);
    });
  }

  playHurt() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.25);
    gain.gain.setValueAtTime(0.28, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  playGameOver() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const notes = [180, 140, 110, 80];
    notes.forEach((freq, idx) => {
      const t = this.ctx.currentTime + idx * 0.14;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.35);
    });
  }

  playLevelComplete() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const notes = [329.63, 392.00, 493.88, 659.25];
    notes.forEach((freq, idx) => {
      const t = this.ctx.currentTime + idx * 0.1;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  playVictory() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const t = this.ctx.currentTime + idx * 0.12;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  playClick() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(800, t);
    osc.frequency.exponentialRampToValueAtTime(300, t + 0.04);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.04);
  }
}

// ============================================================================
// INPUT CONTROLLER
// ============================================================================
class InputController {
  constructor() {
    this.keys = {
      left: false,
      right: false,
      jump: false,
      jumpPressed: false,
      dash: false,
      dashPressed: false,
      interactPressed: false
    };
    this.pauseTriggered = false;

    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.onKeyUp(e));
    window.addEventListener('blur', () => this.reset());
  }

  bindTouchButton(elem, action) {
    if (!elem) return;
    const press = (e) => {
      e.preventDefault();
      elem.classList.add('active');
      if (action === 'left') this.keys.left = true;
      if (action === 'right') this.keys.right = true;
      if (action === 'jump') {
        if (!this.keys.jump) this.keys.jumpPressed = true;
        this.keys.jump = true;
      }
      if (action === 'dash') {
        if (!this.keys.dash) this.keys.dashPressed = true;
        this.keys.dash = true;
      }
      if (action === 'interact') {
        this.keys.interactPressed = true;
      }
    };
    const release = (e) => {
      e.preventDefault();
      elem.classList.remove('active');
      if (action === 'left') this.keys.left = false;
      if (action === 'right') this.keys.right = false;
      if (action === 'jump') this.keys.jump = false;
      if (action === 'dash') this.keys.dash = false;
    };
    elem.addEventListener('pointerdown', press);
    elem.addEventListener('pointerup', release);
    elem.addEventListener('pointercancel', release);
    elem.addEventListener('pointerleave', release);
  }

  onKeyDown(e) {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
      e.preventDefault();
    }

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      this.keys.left = true;
    }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      this.keys.right = true;
    }
    if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
      if (!this.keys.jump) {
        this.keys.jumpPressed = true;
      }
      this.keys.jump = true;
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      if (!this.keys.dash) {
        this.keys.dashPressed = true;
      }
      this.keys.dash = true;
    }
    if (e.code === 'KeyE') {
      this.keys.interactPressed = true;
    }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      this.pauseTriggered = true;
    }
  }

  onKeyUp(e) {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      this.keys.left = false;
    }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      this.keys.right = false;
    }
    if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
      this.keys.jump = false;
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      this.keys.dash = false;
    }
  }

  consumeJumpPress() {
    const val = this.keys.jumpPressed;
    this.keys.jumpPressed = false;
    return val;
  }

  consumeDashPress() {
    const val = this.keys.dashPressed;
    this.keys.dashPressed = false;
    return val;
  }

  consumeInteractPress() {
    const val = this.keys.interactPressed;
    this.keys.interactPressed = false;
    return val;
  }

  consumePauseTrigger() {
    const val = this.pauseTriggered;
    this.pauseTriggered = false;
    return val;
  }

  reset() {
    this.keys.left = false;
    this.keys.right = false;
    this.keys.jump = false;
    this.keys.jumpPressed = false;
    this.keys.dash = false;
    this.keys.dashPressed = false;
    this.keys.interactPressed = false;
    this.pauseTriggered = false;
  }
}

// ============================================================================
// PARTICLE SYSTEM
// ============================================================================
class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  emitDust(x, y, count = 6, color = 'rgba(212, 155, 66, 0.6)') {
    for (let i = 0; i < count; i++) {
      const angle = Math.PI + (Math.random() - 0.5) * Math.PI;
      const speed = Math.random() * 60 + 20;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.4 - 15,
        size: Math.random() * 3 + 2,
        life: 0.4 + Math.random() * 0.3,
        maxLife: 0.7,
        color: color,
        gravity: 60
      });
    }
  }

  emitDashTrail(x, y, facing, count = 5) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 20,
        vx: -facing * (Math.random() * 80 + 30),
        vy: (Math.random() - 0.5) * 30,
        size: Math.random() * 4 + 3,
        life: 0.25 + Math.random() * 0.2,
        maxLife: 0.45,
        color: Math.random() > 0.5 ? 'rgba(255, 200, 80, 0.8)' : 'rgba(235, 145, 45, 0.7)',
        gravity: 0
      });
    }
  }

  emitSparks(x, y, count = 10, color = 'rgba(255, 215, 110, 0.9)') {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 120 + 40;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        size: Math.random() * 2.5 + 1.5,
        life: 0.5 + Math.random() * 0.4,
        maxLife: 0.9,
        color: color,
        gravity: 180
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
    }
  }

  draw(ctx, cameraX) {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x - cameraX, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

// ============================================================================
// CAMERA
// ============================================================================
class Camera {
  constructor(viewportWidth, viewportHeight, levelWidth) {
    this.x = 0;
    this.y = 0;
    this.viewportWidth = viewportWidth;
    this.viewportHeight = viewportHeight;
    this.levelWidth = levelWidth;
  }

  follow(targetX, dt) {
    const desiredX = targetX - this.viewportWidth * 0.36;
    this.x += (desiredX - this.x) * Math.min(1, dt * 7.5);

    if (this.x < 0) this.x = 0;
    const maxX = this.levelWidth - this.viewportWidth;
    if (this.x > maxX) this.x = maxX;
  }

  reset() {
    this.x = 0;
  }
}

// ============================================================================
// PLAYER CHARACTER
// ============================================================================
class Player {
  constructor(x, y) {
    this.spawnX = x;
    this.spawnY = y;
    this.x = x;
    this.y = y;
    this.width = 34;
    this.height = 54;

    // Movement physics
    this.vx = 0;
    this.vy = 0;
    this.accel = 1600;
    this.maxSpeed = 260;
    this.friction = 1800;
    this.airControl = 1100;
    this.jumpForce = -520;
    this.gravity = 1350;

    // Dual Battery Dash System
    this.batteryA = 100;
    this.batteryB = 100;
    this.activeBatteryCell = 'A';
    this.dashCost = 25;
    this.isDashing = false;
    this.dashTimer = 0;
    this.dashDuration = 0.18;
    this.dashSpeed = 540;
    this.dashCooldown = 0;
    this.batteryRegenRate = 6.5;

    // State flags
    this.grounded = false;
    this.facing = 1;
    this.isMoving = false;
    this.coyoteTime = 0;
    this.jumpBuffer = 0;

    // Animation & health
    this.animTimer = 0;
    this.invulnerableTimer = 0;
    this.health = 3;
    this.maxHealth = 3;
    this.lastCheckpoint = { x: x, y: y };
  }

  respawnAtCheckpoint(fullReset = false) {
    if (fullReset) {
      this.health = this.maxHealth;
      this.batteryA = 100;
      this.batteryB = 100;
      this.x = this.spawnX;
      this.y = this.spawnY;
    } else {
      this.x = this.lastCheckpoint.x;
      this.y = this.lastCheckpoint.y;
    }
    this.vx = 0;
    this.vy = 0;
    this.isDashing = false;
    this.dashTimer = 0;
    this.invulnerableTimer = 1.8;
  }

  takeDamage(sound) {
    if (this.invulnerableTimer > 0) return false;
    this.health -= 1;
    this.invulnerableTimer = 1.5;
    this.vy = -280;
    this.vx = -this.facing * 180;
    sound.playHurt();
    return true;
  }

  getDashStatus() {
    if (this.batteryA < this.dashCost && this.batteryB < this.dashCost) {
      return 'LOCKED';
    }
    if (this.dashCooldown > 0) {
      return 'COOLDOWN';
    }
    return 'READY';
  }

  update(dt, input, platforms, movingPlatforms, sound, particles, levelWidth = 4400) {
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer -= dt;
    }
    if (this.dashCooldown > 0) {
      this.dashCooldown -= dt;
    }
    if (this.grounded) {
      this.coyoteTime = 0.12;
    } else {
      this.coyoteTime = Math.max(0, this.coyoteTime - dt);
    }

    if (input.consumeJumpPress()) {
      this.jumpBuffer = 0.14;
    } else {
      this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    }

    // Battery regeneration & Dash execution
    if (!this.isDashing) {
      if (this.batteryA < 100) {
        this.batteryA = Math.min(100, this.batteryA + this.batteryRegenRate * dt);
      }
      if (this.batteryB < 100) {
        this.batteryB = Math.min(100, this.batteryB + this.batteryRegenRate * dt);
      }

      if (input.consumeDashPress() && this.dashCooldown <= 0) {
        let canDash = false;
        if (this.activeBatteryCell === 'A') {
          if (this.batteryA >= this.dashCost) {
            this.batteryA -= this.dashCost;
            this.activeBatteryCell = 'B';
            canDash = true;
          } else if (this.batteryB >= this.dashCost) {
            this.batteryB -= this.dashCost;
            this.activeBatteryCell = 'A';
            canDash = true;
          }
        } else {
          if (this.batteryB >= this.dashCost) {
            this.batteryB -= this.dashCost;
            this.activeBatteryCell = 'A';
            canDash = true;
          } else if (this.batteryA >= this.dashCost) {
            this.batteryA -= this.dashCost;
            this.activeBatteryCell = 'B';
            canDash = true;
          }
        }

        if (canDash) {
          this.isDashing = true;
          this.dashTimer = this.dashDuration;
          this.dashCooldown = 0.32;
          this.vy = 0;
          sound.playDash();
          particles.emitDashTrail(this.x + this.width / 2, this.y + this.height / 2, this.facing, 8);
        }
      }
    }

    if (this.isDashing) {
      this.dashTimer -= dt;
      this.vx = this.facing * this.dashSpeed;
      this.vy = 0;
      particles.emitDashTrail(this.x + this.width / 2, this.y + this.height / 2, this.facing, 3);

      if (this.dashTimer <= 0) {
        this.isDashing = false;
        this.vx *= 0.5;
      }
    } else {
      this.isMoving = false;
      const currentAccel = this.grounded ? this.accel : this.airControl;

      if (input.keys.left && !input.keys.right) {
        this.vx -= currentAccel * dt;
        this.facing = -1;
        this.isMoving = true;
      } else if (input.keys.right && !input.keys.left) {
        this.vx += currentAccel * dt;
        this.facing = 1;
        this.isMoving = true;
      } else {
        if (Math.abs(this.vx) > 0) {
          const sign = Math.sign(this.vx);
          const decel = this.friction * dt;
          if (Math.abs(this.vx) <= decel) {
            this.vx = 0;
          } else {
            this.vx -= sign * decel;
          }
        }
      }

      if (this.vx > this.maxSpeed) this.vx = this.maxSpeed;
      if (this.vx < -this.maxSpeed) this.vx = -this.maxSpeed;

      if (this.jumpBuffer > 0 && this.coyoteTime > 0) {
        this.vy = this.jumpForce;
        this.grounded = false;
        this.coyoteTime = 0;
        this.jumpBuffer = 0;
        sound.playJump();
        particles.emitDust(this.x + this.width / 2, this.y + this.height, 6);
      }

      if (!input.keys.jump && this.vy < -180) {
        this.vy += this.gravity * dt * 1.5;
      }

      this.vy += this.gravity * dt;
      if (this.vy > 800) this.vy = 800;
    }

    if (this.grounded && this.isMoving) {
      this.animTimer += dt * 12;
    } else {
      this.animTimer += dt * 3;
    }

    const allPlatforms = [...platforms, ...movingPlatforms];

    this.x += this.vx * dt;
    if (this.x < 0) {
      this.x = 0;
      this.vx = 0;
      if (this.isDashing) this.isDashing = false;
    } else if (this.x > levelWidth - this.width) {
      this.x = levelWidth - this.width;
      this.vx = 0;
      if (this.isDashing) this.isDashing = false;
    }
    this.checkHorizontalCollisions(allPlatforms);

    const wasGrounded = this.grounded;
    this.grounded = false;
    this.y += this.vy * dt;
    this.checkVerticalCollisions(allPlatforms, sound, particles, wasGrounded);
  }

  checkHorizontalCollisions(platforms) {
    for (const p of platforms) {
      if (p.isPassThrough) continue;
      if (
        this.x < p.x + p.width &&
        this.x + this.width > p.x &&
        this.y < p.y + p.height - 4 &&
        this.y + this.height > p.y + 4
      ) {
        if (this.vx > 0) {
          this.x = p.x - this.width;
          this.vx = 0;
          if (this.isDashing) this.isDashing = false;
        } else if (this.vx < 0) {
          this.x = p.x + p.width;
          this.vx = 0;
          if (this.isDashing) this.isDashing = false;
        }
      }
    }
  }

  checkVerticalCollisions(platforms, sound, particles, wasGrounded) {
    for (const p of platforms) {
      if (this.x + this.width > p.x + 3 && this.x < p.x + p.width - 3) {
        if (this.vy >= 0) {
          const prevY = this.y - this.vy * 0.02;
          if (this.y + this.height >= p.y && prevY + this.height <= p.y + 14) {
            this.y = p.y - this.height;
            this.vy = 0;
            this.grounded = true;

            if (p.dx) {
              this.x += p.dx;
            }

            if (!wasGrounded) {
              sound.playLand();
              particles.emitDust(this.x + this.width / 2, this.y + this.height, 5);
            }
          }
        } else if (this.vy < 0 && !p.isPassThrough) {
          if (this.y <= p.y + p.height && this.y >= p.y) {
            this.y = p.y + p.height;
            this.vy = 0;
          }
        }
      }
    }
  }

  draw(ctx, cameraX) {
    if (this.invulnerableTimer > 0 && Math.floor(this.invulnerableTimer * 12) % 2 === 0) {
      return;
    }

    ctx.save();
    ctx.translate(Math.round(this.x - cameraX + this.width / 2), Math.round(this.y + this.height));

    if (this.facing === -1) {
      ctx.scale(-1, 1);
    }

    if (this.isDashing) {
      ctx.shadowColor = '#ffd272';
      ctx.shadowBlur = 15;
    }

    const runCycle = this.isMoving ? Math.sin(this.animTimer) : 0;
    const runCycleCos = this.isMoving ? Math.cos(this.animTimer) : Math.sin(this.animTimer * 0.8) * 0.4;
    const isJumping = !this.grounded;

    // Damage recoil tint right after hit
    if (this.invulnerableTimer > 1.1) {
      ctx.shadowColor = '#ff3b28';
      ctx.shadowBlur = 14;
    }

    // Legs
    const legOffset1 = isJumping ? 8 : runCycle * 8;
    const legOffset2 = isJumping ? -6 : -runCycle * 8;

    ctx.fillStyle = '#2d1c12';
    ctx.fillRect(-9 + legOffset1 * 0.4, -18, 6, 12);
    ctx.fillStyle = '#6e3c1a';
    ctx.fillRect(-11 + legOffset1 * 0.5, -8, 8, 8);
    ctx.fillStyle = '#d49b42';
    ctx.fillRect(-6 + legOffset1 * 0.5, -6, 2, 3);

    ctx.fillStyle = '#22150d';
    ctx.fillRect(2 + legOffset2 * 0.4, -18, 6, 12);
    ctx.fillStyle = '#592e12';
    ctx.fillRect(0 + legOffset2 * 0.5, -8, 8, 8);
    ctx.fillStyle = '#d49b42';
    ctx.fillRect(5 + legOffset2 * 0.5, -6, 2, 3);

    // Torso / Apron
    const bob = isJumping ? -2 : Math.abs(runCycleCos) * 2;
    const torsoY = -38 - bob;

    ctx.fillStyle = '#eddcc4';
    ctx.fillRect(-10, torsoY, 20, 22);

    ctx.fillStyle = '#804822';
    ctx.beginPath();
    ctx.moveTo(-8, torsoY + 4);
    ctx.lineTo(8, torsoY + 4);
    ctx.lineTo(10, torsoY + 22);
    ctx.lineTo(-10, torsoY + 22);
    ctx.closePath();
    ctx.fill();

    // Dual Battery pack on back
    ctx.fillStyle = '#1f130a';
    ctx.fillRect(-13, torsoY + 4, 4, 14);
    ctx.fillStyle = this.batteryA > 20 ? '#4ecdc4' : '#e74c3c';
    ctx.fillRect(-12, torsoY + 6, 2, 4);
    ctx.fillStyle = this.batteryB > 20 ? '#ffc857' : '#e74c3c';
    ctx.fillRect(-12, torsoY + 12, 2, 4);

    ctx.fillStyle = '#562f14';
    ctx.fillRect(-4, torsoY + 12, 8, 7);
    ctx.fillStyle = '#c7d0d8';
    ctx.fillRect(-2, torsoY + 8, 1.5, 4);
    ctx.fillRect(1, torsoY + 8, 1.5, 4);

    ctx.strokeStyle = '#382012';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-7, torsoY + 4);
    ctx.lineTo(-4, torsoY - 4);
    ctx.moveTo(7, torsoY + 4);
    ctx.lineTo(4, torsoY - 4);
    ctx.stroke();

    // Arms
    const armAngle = isJumping ? -0.8 : (this.isDashing ? 0.9 : runCycle * 0.6);

    ctx.save();
    ctx.translate(-7, torsoY + 4);
    ctx.rotate(-armAngle);
    ctx.fillStyle = '#eddcc4';
    ctx.fillRect(-2, 0, 5, 12);
    ctx.fillStyle = '#d9a16a';
    ctx.beginPath();
    ctx.arc(0, 13, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(7, torsoY + 4);
    ctx.rotate(armAngle);
    ctx.fillStyle = '#eddcc4';
    ctx.fillRect(-2, 0, 5, 12);
    ctx.fillStyle = '#d9a16a';
    ctx.beginPath();
    ctx.arc(0, 13, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d49b42';
    ctx.fillRect(-1, 12, 3, 7);
    ctx.restore();

    // Head, Face & Goggles
    const headY = torsoY - 14;

    ctx.fillStyle = '#d9a16a';
    ctx.fillRect(-3, torsoY - 2, 6, 4);

    ctx.fillStyle = '#f0b884';
    ctx.beginPath();
    ctx.arc(0, headY, 8.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#22140d';
    ctx.fillRect(2.5, headY - 1, 2.5, 2.5);
    ctx.fillStyle = '#fff';
    ctx.fillRect(3.5, headY - 1.5, 1, 1);

    ctx.fillStyle = '#3a2113';
    ctx.beginPath();
    ctx.arc(-1, headY - 3, 9, Math.PI, 0);
    ctx.lineTo(8, headY);
    ctx.lineTo(-9, headY + 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#b8862d';
    ctx.beginPath();
    ctx.arc(2, headY - 4, 3.5, 0, Math.PI * 2);
    ctx.arc(-4, headY - 4, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffdf85';
    ctx.beginPath();
    ctx.arc(2, headY - 4, 2, 0, Math.PI * 2);
    ctx.arc(-4, headY - 4, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5c331a';
    ctx.fillRect(-9, headY - 5, 3, 2);

    ctx.restore();
  }
}

// ============================================================================
// STROBOSCOPE MACHINE
// ============================================================================
class StroboscopeMachine {
  constructor(id, x, y, connectedGearIds = [], connectedBarrierIds = []) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.width = 44;
    this.height = 68;
    this.connectedGearIds = connectedGearIds;
    this.connectedBarrierIds = connectedBarrierIds;
    this.activationDistance = 75;

    this.activeTimer = 0;
    this.duration = 5.0;
    this.slitsRotation = 0;
  }

  isPlayerInRange(player) {
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    const sx = this.x + this.width / 2;
    const sy = this.y + this.height / 2;
    return Math.hypot(px - sx, py - sy) <= this.activationDistance;
  }

  activate(sound, particles) {
    this.activeTimer = this.duration;
    sound.playStroboscopeActivate();
    particles.emitSparks(this.x + this.width / 2, this.y + 20, 16, '#ffea78');
  }

  update(dt, sound, particles) {
    if (this.activeTimer > 0) {
      this.activeTimer -= dt;
      this.slitsRotation += dt * 8;
      if (this.activeTimer <= 0) {
        this.activeTimer = 0;
        sound.playStroboscopeExpire();
      }
    } else {
      this.slitsRotation += dt * 1.5;
    }
  }

  draw(ctx, cameraX) {
    const rx = this.x - cameraX;
    if (rx < -100 || rx > 1150) return;

    ctx.save();
    ctx.translate(rx + this.width / 2, this.y + this.height);

    ctx.fillStyle = '#2d180c';
    ctx.fillRect(-18, -14, 36, 14);
    ctx.fillStyle = '#b8862d';
    ctx.fillRect(-16, -14, 32, 3);

    ctx.fillStyle = '#5c3514';
    ctx.fillRect(-8, -45, 16, 31);
    ctx.strokeStyle = '#c4933b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-8, -45, 16, 31);

    const headY = -52;
    const isActive = this.activeTimer > 0;

    if (isActive) {
      const fieldGlow = ctx.createRadialGradient(0, headY, 10, 0, headY, 80);
      fieldGlow.addColorStop(0, 'rgba(255, 235, 120, 0.7)');
      fieldGlow.addColorStop(0.5, 'rgba(235, 160, 40, 0.25)');
      fieldGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = fieldGlow;
      ctx.beginPath();
      ctx.arc(0, headY, 80, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = isActive ? '#9e621d' : '#452611';
    ctx.beginPath();
    ctx.arc(0, headY, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d49b42';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.save();
    ctx.translate(0, headY);
    ctx.rotate(this.slitsRotation);
    const slits = 8;
    for (let i = 0; i < slits; i++) {
      ctx.rotate((Math.PI * 2) / slits);
      ctx.fillStyle = isActive ? '#fffae0' : '#88501e';
      ctx.fillRect(-1.5, -16, 3, 10);
    }
    ctx.restore();

    ctx.fillStyle = isActive ? '#fffbcf' : '#ffc857';
    ctx.beginPath();
    ctx.arc(0, headY, 6, 0, Math.PI * 2);
    ctx.fill();

    if (isActive) {
      ctx.fillStyle = 'rgba(26, 12, 6, 0.9)';
      ctx.strokeStyle = '#ffd272';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-24, headY - 32, 48, 18, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffebaa';
      ctx.font = 'bold 11px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${this.activeTimer.toFixed(1)}s`, 0, headY - 19);
    }

    ctx.restore();
  }
}

// ============================================================================
// GEAR
// ============================================================================
class Gear {
  constructor(id, x, y, radius, teeth, speed, isHazard = true, stroboscopeId = null) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.teeth = teeth;
    this.speed = speed;
    this.rotation = 0;
    this.isHazard = isHazard;
    this.stroboscopeId = stroboscopeId;
    this.isFrozen = false;

    this.platform = {
      x: this.x - this.radius * 0.85,
      y: this.y - this.radius,
      width: this.radius * 1.7,
      height: 18,
      type: 'frozen_gear'
    };
  }

  update(dt, stroboscopes) {
    if (this.stroboscopeId) {
      const strobe = stroboscopes.find((s) => s.id === this.stroboscopeId);
      this.isFrozen = strobe && strobe.activeTimer > 0;
    }

    if (!this.isFrozen) {
      this.rotation += this.speed * dt;
    }
  }

  checkPlayerHazard(player) {
    if (this.isFrozen || !this.isHazard) return false;
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    const dist = Math.hypot(px - this.x, py - this.y);
    return dist < this.radius + 12;
  }

  draw(ctx, cameraX) {
    const rx = this.x - cameraX;
    if (rx + this.radius < -50 || rx - this.radius > 1100) return;

    ctx.save();
    ctx.translate(rx, this.y);
    ctx.rotate(this.rotation);

    const color = this.isFrozen ? '#a07530' : (this.isHazard ? '#84421b' : '#966723');
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius - 6, 0, Math.PI * 2);
    ctx.fill();

    const toothAngle = (Math.PI * 2) / this.teeth;
    ctx.fillStyle = color;
    for (let i = 0; i < this.teeth; i++) {
      ctx.save();
      ctx.rotate(i * toothAngle);
      ctx.fillRect(-toothAngle * this.radius * 0.35, -this.radius - 5, toothAngle * this.radius * 0.7, 12);
      ctx.restore();
    }

    if (this.isFrozen) {
      ctx.restore();
      ctx.save();
      ctx.translate(rx, this.y);

      const stasisGrad = ctx.createRadialGradient(0, 0, this.radius * 0.4, 0, 0, this.radius + 14);
      stasisGrad.addColorStop(0, 'rgba(255, 235, 120, 0.4)');
      stasisGrad.addColorStop(0.8, 'rgba(235, 155, 30, 0.25)');
      stasisGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = stasisGrad;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#fff0a8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 220, 110, 0.85)';
      ctx.fillRect(-this.radius * 0.85, -this.radius - 2, this.radius * 1.7, 5);

      ctx.restore();
      return;
    }

    ctx.strokeStyle = this.isHazard ? '#d9532f' : 'rgba(255, 220, 140, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius - 8, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#1c0f08';
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e6b353';
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.16, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

// ============================================================================
// DISSONANT STRING BARRIER
// ============================================================================
class DissonantStringBarrier {
  constructor(id, x, y, height, stroboscopeId = null) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.width = 24;
    this.height = height;
    this.stroboscopeId = stroboscopeId;
    this.isDisabled = false;
    this.vibeTimer = 0;
  }

  update(dt, stroboscopes) {
    this.vibeTimer += dt * 15;
    if (this.stroboscopeId) {
      const strobe = stroboscopes.find((s) => s.id === this.stroboscopeId);
      this.isDisabled = strobe && strobe.activeTimer > 0;
    }
  }

  checkCollision(player) {
    if (this.isDisabled) return false;
    return (
      player.x < this.x + this.width &&
      player.x + player.width > this.x &&
      player.y < this.y + this.height &&
      player.y + player.height > this.y
    );
  }

  draw(ctx, cameraX) {
    const rx = this.x - cameraX;
    if (rx < -50 || rx > 1100) return;

    ctx.save();
    ctx.translate(rx, this.y);

    ctx.fillStyle = '#3a2012';
    ctx.fillRect(0, 0, this.width, 14);
    ctx.fillRect(0, this.height - 14, this.width, 14);
    ctx.fillStyle = '#b8862d';
    ctx.fillRect(2, 0, this.width - 4, 3);
    ctx.fillRect(2, this.height - 3, this.width - 4, 3);

    const stringCount = 4;
    const spacing = (this.width - 6) / (stringCount - 1);

    for (let i = 0; i < stringCount; i++) {
      const sx = 3 + i * spacing;
      const vibe = this.isDisabled ? 0 : Math.sin(this.vibeTimer + i) * 2;

      ctx.beginPath();
      ctx.moveTo(sx, 14);
      ctx.quadraticCurveTo(sx + vibe, this.height / 2, sx, this.height - 14);

      if (this.isDisabled) {
        ctx.strokeStyle = 'rgba(255, 235, 140, 0.25)';
        ctx.lineWidth = 1;
      } else {
        ctx.strokeStyle = '#e6532b';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#ff4422';
        ctx.shadowBlur = 8;
      }
      ctx.stroke();
    }

    ctx.restore();
  }
}

// ============================================================================
// MOVING PLATFORM
// ============================================================================
class MovingPlatform {
  constructor(x, y, width, height, moveDistX, moveDistY, speed) {
    this.startX = x;
    this.startY = y;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.moveDistX = moveDistX;
    this.moveDistY = moveDistY;
    this.speed = speed;
    this.progress = 0;
    this.dx = 0;
    this.dy = 0;
    this.vx = 0;
    this.vy = 0;
    this.type = 'moving_platform';
  }

  update(dt) {
    this.progress += dt * this.speed;
    const prevX = this.x;
    const prevY = this.y;

    const offset = (Math.sin(this.progress) + 1) * 0.5;
    this.x = this.startX + this.moveDistX * offset;
    this.y = this.startY + this.moveDistY * offset;

    this.dx = this.x - prevX;
    this.dy = this.y - prevY;
    this.vx = dt > 0 ? this.dx / dt : 0;
    this.vy = dt > 0 ? this.dy / dt : 0;
  }

  draw(ctx, cameraX) {
    const rx = this.x - cameraX;
    if (rx + this.width < -50 || rx > 1100) return;

    ctx.fillStyle = '#61381b';
    ctx.fillRect(rx, this.y, this.width, this.height);
    ctx.fillStyle = '#d49b42';
    ctx.fillRect(rx, this.y, this.width, 3);

    ctx.strokeStyle = '#382012';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(rx + 10, this.y);
    ctx.lineTo(rx + 10, 0);
    ctx.moveTo(rx + this.width - 10, this.y);
    ctx.lineTo(rx + this.width - 10, 0);
    ctx.stroke();
  }
}

// ============================================================================
// FALLING ROSIN HAZARD
// ============================================================================
class FallingRosinHazard {
  constructor(x, pipeY, groundY, interval = 2.8) {
    this.x = x;
    this.pipeY = pipeY;
    this.groundY = groundY;
    this.interval = interval;
    this.timer = 0;
    this.dropY = pipeY;
    this.isFalling = false;
    this.vy = 0;
  }

  update(dt, player, sound, particles) {
    this.timer += dt;
    if (!this.isFalling) {
      if (this.timer >= this.interval) {
        this.isFalling = true;
        this.dropY = this.pipeY;
        this.vy = 80;
        this.timer = 0;
      }
    } else {
      this.vy += 700 * dt;
      this.dropY += this.vy * dt;

      if (
        player.x < this.x + 8 &&
        player.x + player.width > this.x - 8 &&
        player.y < this.dropY + 8 &&
        player.y + player.height > this.dropY - 8
      ) {
        player.takeDamage(sound);
        this.isFalling = false;
        particles.emitSparks(this.x, this.dropY, 8, '#e6532b');
      }

      if (this.dropY >= this.groundY) {
        this.isFalling = false;
        particles.emitSparks(this.x, this.groundY, 6, '#d49331');
      }
    }
  }

  draw(ctx, cameraX) {
    const rx = this.x - cameraX;
    if (rx < -30 || rx > 1050) return;

    ctx.fillStyle = '#b8862d';
    ctx.fillRect(rx - 5, this.pipeY - 6, 10, 6);

    if (this.isFalling) {
      ctx.fillStyle = '#ff7b2b';
      ctx.beginPath();
      ctx.arc(rx, this.dropY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe082';
      ctx.beginPath();
      ctx.arc(rx, this.dropY - 2, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const swell = Math.min(5, (this.timer / this.interval) * 5);
      if (swell > 1.5) {
        ctx.fillStyle = '#ff9838';
        ctx.beginPath();
        ctx.arc(rx, this.pipeY + swell, swell, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

// ============================================================================
// CHECKPOINT
// ============================================================================
class Checkpoint {
  constructor(x, y, respawnX, respawnY) {
    this.x = x;
    this.y = y;
    this.respawnX = respawnX;
    this.respawnY = respawnY;
    this.width = 30;
    this.height = 70;
    this.active = false;
  }

  checkActivation(player, sound, particles) {
    if (this.active) return false;
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;

    if (Math.hypot(px - cx, py - cy) < 45) {
      this.active = true;
      player.lastCheckpoint = { x: this.respawnX, y: this.respawnY };
      sound.playCheckpoint();
      particles.emitSparks(this.x + this.width / 2, this.y + 15, 20, '#ffc857');
      return true;
    }
    return false;
  }

  draw(ctx, cameraX) {
    const rx = this.x - cameraX;
    if (rx < -50 || rx > 1100) return;

    ctx.save();
    ctx.translate(rx + this.width / 2, this.y + this.height);

    ctx.fillStyle = '#221207';
    ctx.fillRect(-12, -8, 24, 8);

    ctx.fillStyle = '#8f5c22';
    ctx.fillRect(-4, -54, 8, 46);

    ctx.fillStyle = this.active ? '#d49b42' : '#452611';
    ctx.fillRect(-10, -68, 20, 14);

    if (this.active) {
      const glow = ctx.createRadialGradient(0, -61, 3, 0, -61, 35);
      glow.addColorStop(0, 'rgba(255, 220, 100, 0.9)');
      glow.addColorStop(0.5, 'rgba(240, 150, 40, 0.4)');
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -61, 35, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff4ce';
      ctx.beginPath();
      ctx.arc(0, -61, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

// ============================================================================
// LEVEL CONFIGURATIONS
// ============================================================================
class LevelData {
  static getLevel(num) {
    if (num === 1) return LevelData.buildLevel1();
    if (num === 2) return LevelData.buildLevel2();
    return LevelData.buildLevel3();
  }

  static buildLevel1() {
    return {
      id: 1,
      title: 'Level 1: The Artisan\'s Workshop',
      width: 2800,
      playerStart: { x: 70, y: 410 },
      platforms: [
        { x: 0, y: 470, width: 440, height: 110, type: 'bench' },
        { x: 500, y: 420, width: 180, height: 160, type: 'bench' },
        { x: 740, y: 360, width: 200, height: 220, type: 'bench' },
        { x: 1000, y: 400, width: 220, height: 180, type: 'bench' },
        { x: 1540, y: 360, width: 240, height: 220, type: 'bench' },
        { x: 1840, y: 300, width: 190, height: 24, type: 'plank' },
        { x: 2100, y: 390, width: 220, height: 190, type: 'bench' },
        { x: 2400, y: 460, width: 400, height: 120, type: 'bench' }
      ],
      movingPlatforms: [],
      stroboscopes: [
        new StroboscopeMachine('strobe1', 1140, 332, ['gear1_1', 'gear1_2'])
      ],
      gears: [
        new Gear('gear1_1', 1300, 410, 52, 14, 1.2, true, 'strobe1'),
        new Gear('gear1_2', 1420, 380, 48, 12, -1.4, true, 'strobe1')
      ],
      stringBarriers: [],
      hazards: [],
      checkpoints: [
        new Checkpoint(1010, 330, 1010, 330)
      ],
      collectibles: [
        { x: 240, y: 420 }, { x: 580, y: 370 }, { x: 820, y: 310 },
        { x: 1080, y: 350 }, { x: 1300, y: 320 }, { x: 1420, y: 300 },
        { x: 1640, y: 310 }, { x: 1920, y: 250 }, { x: 2200, y: 340 },
        { x: 2500, y: 410 }
      ],
      exitChamber: { x: 2580, y: 330, width: 90, height: 130 }
    };
  }

  static buildLevel2() {
    return {
      id: 2,
      title: 'Level 2: The Mechanical Workshop',
      width: 3800,
      playerStart: { x: 70, y: 410 },
      platforms: [
        { x: 0, y: 470, width: 360, height: 110, type: 'bench' },
        { x: 420, y: 410, width: 170, height: 170, type: 'bench' },
        { x: 760, y: 410, width: 220, height: 170, type: 'bench' },
        { x: 1040, y: 350, width: 240, height: 230, type: 'bench' },
        { x: 1530, y: 280, width: 170, height: 24, type: 'plank' },
        { x: 1740, y: 340, width: 210, height: 240, type: 'bench' },
        { x: 2320, y: 380, width: 240, height: 200, type: 'bench' },
        { x: 2890, y: 330, width: 190, height: 250, type: 'bench' },
        { x: 3150, y: 270, width: 180, height: 24, type: 'soundboard' },
        { x: 3400, y: 460, width: 400, height: 120, type: 'bench' }
      ],
      movingPlatforms: [
        new MovingPlatform(2000, 360, 120, 22, 140, 0, 1.7)
      ],
      stroboscopes: [
        new StroboscopeMachine('strobe2_1', 1190, 282, ['gear2_1'], ['barrier2_1']),
        new StroboscopeMachine('strobe2_2', 2480, 312, ['gear2_2', 'gear2_3'], ['barrier2_2'])
      ],
      gears: [
        new Gear('gear2_1', 1420, 390, 54, 16, 1.5, true, 'strobe2_1'),
        new Gear('gear2_2', 2650, 400, 50, 14, -1.3, true, 'strobe2_2'),
        new Gear('gear2_3', 2770, 360, 46, 12, 1.6, true, 'strobe2_2')
      ],
      stringBarriers: [
        new DissonantStringBarrier('barrier2_1', 1310, 210, 170, 'strobe2_1'),
        new DissonantStringBarrier('barrier2_2', 2850, 200, 170, 'strobe2_2')
      ],
      hazards: [
        new FallingRosinHazard(880, 140, 410, 2.6),
        new FallingRosinHazard(1850, 140, 340, 3.0),
        new FallingRosinHazard(3240, 140, 270, 2.4)
      ],
      checkpoints: [
        new Checkpoint(1760, 270, 1760, 270)
      ],
      collectibles: [
        { x: 200, y: 420 }, { x: 500, y: 360 }, { x: 670, y: 350 },
        { x: 860, y: 360 }, { x: 1100, y: 300 }, { x: 1420, y: 300 },
        { x: 1610, y: 230 }, { x: 1840, y: 290 }, { x: 2120, y: 310 },
        { x: 2400, y: 330 }, { x: 2650, y: 320 }, { x: 2980, y: 280 },
        { x: 3500, y: 410 }
      ],
      exitChamber: { x: 3580, y: 330, width: 90, height: 130 }
    };
  }

  static buildLevel3() {
    return {
      id: 3,
      title: 'Level 3: The Grand Luthier Workshop',
      width: 4400,
      playerStart: { x: 70, y: 410 },
      platforms: [
        { x: 0, y: 470, width: 380, height: 110, type: 'bench' },
        { x: 440, y: 390, width: 180, height: 190, type: 'bench' },
        { x: 690, y: 330, width: 220, height: 250, type: 'bench' },
        { x: 1160, y: 360, width: 190, height: 220, type: 'bench' },
        { x: 1420, y: 290, width: 240, height: 26, type: 'soundboard' },
        { x: 1980, y: 360, width: 260, height: 220, type: 'bench' },
        { x: 2530, y: 290, width: 200, height: 24, type: 'plank' },
        { x: 2960, y: 380, width: 240, height: 200, type: 'bench' },
        { x: 3260, y: 320, width: 200, height: 260, type: 'bench' },
        { x: 3540, y: 260, width: 200, height: 24, type: 'soundboard' },
        { x: 3940, y: 420, width: 460, height: 160, type: 'bench' }
      ],
      movingPlatforms: [
        new MovingPlatform(1710, 310, 110, 22, 110, 0, 1.6),
        new MovingPlatform(2790, 380, 110, 22, 0, -100, 1.5)
      ],
      stroboscopes: [
        new StroboscopeMachine('strobe3_1', 790, 262, ['gear3_1', 'gear3_2'], ['barrier3_1']),
        new StroboscopeMachine('strobe3_2', 2160, 292, ['gear3_3', 'gear3_4']),
        new StroboscopeMachine('strobe3_3', 3380, 252, ['gear3_5'], ['barrier3_2'])
      ],
      gears: [
        new Gear('gear3_1', 970, 390, 50, 14, 1.4, true, 'strobe3_1'),
        new Gear('gear3_2', 1070, 360, 46, 12, -1.6, true, 'strobe3_1'),
        new Gear('gear3_3', 2320, 380, 50, 14, 1.5, true, 'strobe3_2'),
        new Gear('gear3_4', 2430, 350, 46, 12, -1.8, true, 'strobe3_2'),
        new Gear('gear3_5', 3830, 360, 56, 18, 1.5, true, 'strobe3_3')
      ],
      stringBarriers: [
        new DissonantStringBarrier('barrier3_1', 1320, 200, 160, 'strobe3_1'),
        new DissonantStringBarrier('barrier3_2', 3500, 170, 150, 'strobe3_3')
      ],
      hazards: [
        new FallingRosinHazard(520, 140, 390, 2.5),
        new FallingRosinHazard(1240, 140, 360, 2.8),
        new FallingRosinHazard(1530, 140, 290, 2.2),
        new FallingRosinHazard(3090, 140, 380, 2.5),
        new FallingRosinHazard(3640, 140, 260, 2.1)
      ],
      checkpoints: [
        new Checkpoint(2000, 290, 2000, 290),
        new Checkpoint(2980, 310, 2980, 310)
      ],
      collectibles: [
        { x: 180, y: 420 }, { x: 520, y: 340 }, { x: 740, y: 280 },
        { x: 970, y: 320 }, { x: 1070, y: 300 }, { x: 1240, y: 310 },
        { x: 1530, y: 240 }, { x: 1820, y: 260 }, { x: 2090, y: 310 },
        { x: 2320, y: 300 }, { x: 2630, y: 240 }, { x: 3060, y: 330 },
        { x: 3320, y: 270 }, { x: 3640, y: 210 }, { x: 3830, y: 280 },
        { x: 4060, y: 370 }
      ],
      exitChamber: { x: 4180, y: 290, width: 90, height: 130 }
    };
  }
}

// ============================================================================
// LEVEL RUNTIME MANAGER & ENVIRONMENT RENDERER
// ============================================================================
class LevelRuntime {
  constructor(levelNum = 1) {
    this.levelNum = levelNum;
    this.load(levelNum);
  }

  load(levelNum) {
    this.levelNum = levelNum;
    const data = LevelData.getLevel(levelNum);
    this.id = data.id;
    this.title = data.title;
    this.width = data.width;
    this.height = 576;
    this.playerStart = data.playerStart;

    this.platforms = data.platforms;
    this.movingPlatforms = data.movingPlatforms;
    this.stroboscopes = data.stroboscopes;
    this.gears = data.gears;
    this.stringBarriers = data.stringBarriers;
    this.hazards = data.hazards;
    this.checkpoints = data.checkpoints;

    this.collectibles = data.collectibles.map((pos, idx) => ({
      x: pos.x,
      y: pos.y,
      baseY: pos.y,
      radius: 12,
      collected: false,
      noteIndex: idx
    }));

    this.exitChamber = {
      ...data.exitChamber,
      ringRotation: 0,
      strobePulse: 0
    };

    this.lamps = [
      { x: 180, y: 70, length: 110 },
      { x: 680, y: 60, length: 125 },
      { x: 1250, y: 70, length: 100 },
      { x: 1850, y: 55, length: 120 },
      { x: 2450, y: 65, length: 95 },
      { x: 3050, y: 70, length: 110 },
      { x: 3650, y: 80, length: 135 }
    ];
  }

  getActiveFrozenPlatforms() {
    const frozenPlats = [];
    for (const g of this.gears) {
      if (g.isFrozen) {
        frozenPlats.push(g.platform);
      }
    }
    return frozenPlats;
  }

  update(dt, player, sound, particles) {
    for (const s of this.stroboscopes) {
      s.update(dt, sound, particles);
    }
    for (const g of this.gears) {
      g.update(dt, this.stroboscopes);
    }
    for (const b of this.stringBarriers) {
      b.update(dt, this.stroboscopes);
    }
    for (const mp of this.movingPlatforms) {
      mp.update(dt);
    }
    for (const h of this.hazards) {
      h.update(dt, player, sound, particles);
    }

    const time = performance.now() * 0.003;
    for (const n of this.collectibles) {
      if (!n.collected) {
        n.y = n.baseY + Math.sin(time + n.x * 0.01) * 6;
      }
    }

    if (this.exitChamber) {
      this.exitChamber.ringRotation += dt * 1.8;
      this.exitChamber.strobePulse = (Math.sin(performance.now() * 0.005) + 1) * 0.5;
    }
  }

  updateAmbient(dt) {
    for (const g of this.gears) {
      g.update(dt, this.stroboscopes);
    }
    const time = performance.now() * 0.003;
    for (const n of this.collectibles) {
      if (!n.collected) {
        n.y = n.baseY + Math.sin(time + n.x * 0.01) * 6;
      }
    }
    if (this.exitChamber) {
      this.exitChamber.ringRotation += dt * 1.8;
      this.exitChamber.strobePulse = (Math.sin(performance.now() * 0.005) + 1) * 0.5;
    }
  }

  drawParallaxFar(ctx, cameraX, canvasWidth, canvasHeight) {
    const factor = 0.15;
    const offsetX = cameraX * factor;

    const wallGrad = ctx.createLinearGradient(0, 0, 0, canvasHeight);
    wallGrad.addColorStop(0, '#150a06');
    wallGrad.addColorStop(0.6, '#24140c');
    wallGrad.addColorStop(1, '#180b06');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    const windowSpacing = 520;
    const startIdx = Math.floor(offsetX / windowSpacing);
    const endIdx = startIdx + Math.ceil(canvasWidth / windowSpacing) + 1;

    for (let i = startIdx; i <= endIdx; i++) {
      const winX = i * windowSpacing - offsetX;
      const winY = 60;
      const winW = 140;
      const winH = 220;

      ctx.fillStyle = '#1c0f09';
      ctx.beginPath();
      ctx.arc(winX + winW / 2, winY + winW / 2, winW / 2 + 8, Math.PI, 0);
      ctx.rect(winX - 8, winY + winW / 2, winW + 16, winH - winW / 2);
      ctx.fill();

      const skyGrad = ctx.createRadialGradient(
        winX + winW / 2, winY + 90, 10,
        winX + winW / 2, winY + 90, winH
      );
      skyGrad.addColorStop(0, 'rgba(255, 195, 85, 0.45)');
      skyGrad.addColorStop(0.5, 'rgba(196, 110, 35, 0.25)');
      skyGrad.addColorStop(1, 'rgba(40, 20, 12, 0.1)');
      ctx.fillStyle = skyGrad;
      ctx.beginPath();
      ctx.arc(winX + winW / 2, winY + winW / 2, winW / 2, Math.PI, 0);
      ctx.rect(winX, winY + winW / 2, winW, winH - winW / 2);
      ctx.fill();

      ctx.strokeStyle = '#160b06';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(winX + winW / 2, winY);
      ctx.lineTo(winX + winW / 2, winY + winH);
      ctx.moveTo(winX, winY + 110);
      ctx.lineTo(winX + winW, winY + 110);
      ctx.moveTo(winX, winY + 165);
      ctx.lineTo(winX + winW, winY + 165);
      ctx.stroke();

      const shelfX = winX + 180;
      ctx.fillStyle = '#1c100a';
      ctx.fillRect(shelfX, 230, 160, 8);
      this.drawInstrumentSilhouette(ctx, shelfX + 35, 185);
      this.drawInstrumentSilhouette(ctx, shelfX + 105, 185);
    }
  }

  drawInstrumentSilhouette(ctx, x, y, scale = 1.0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#120905';
    ctx.beginPath();
    ctx.arc(0, 16, 12, 0, Math.PI * 2);
    ctx.arc(0, 34, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-2, -8, 4, 24);
    ctx.beginPath();
    ctx.arc(0, -9, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawParallaxMid(ctx, cameraX, canvasWidth, canvasHeight) {
    const factor = 0.4;
    const offsetX = cameraX * factor;

    ctx.strokeStyle = '#5a3818';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, 140);
    ctx.lineTo(canvasWidth, 140);
    ctx.stroke();

    ctx.fillStyle = '#8f5c22';
    for (let px = - (offsetX % 220); px < canvasWidth; px += 220) {
      ctx.fillRect(px, 133, 14, 14);
      if (Math.floor(px) % 440 < 50) {
        ctx.beginPath();
        ctx.arc(px + 7, 120, 12, 0, Math.PI * 2);
        ctx.fillStyle = '#edd6b1';
        ctx.fill();
        ctx.strokeStyle = '#b8862d';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.strokeStyle = '#b02010';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px + 7, 120);
        ctx.lineTo(px + 13, 115);
        ctx.stroke();
      }
    }
  }

  drawPlatformsAndProps(ctx, cameraX, canvasWidth, canvasHeight) {
    for (const l of this.lamps) {
      const lampX = l.x - cameraX;
      if (lampX > -150 && lampX < canvasWidth + 150) {
        ctx.strokeStyle = '#3a2012';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(lampX, 0);
        ctx.lineTo(lampX, l.y + l.length);
        ctx.stroke();

        const bulbY = l.y + l.length;
        const glow = ctx.createRadialGradient(lampX, bulbY, 5, lampX, bulbY, 180);
        glow.addColorStop(0, 'rgba(255, 205, 90, 0.45)');
        glow.addColorStop(0.35, 'rgba(235, 145, 45, 0.16)');
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(lampX, bulbY, 180, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#b8862d';
        ctx.beginPath();
        ctx.moveTo(lampX - 16, bulbY);
        ctx.lineTo(lampX + 16, bulbY);
        ctx.lineTo(lampX + 5, bulbY - 12);
        ctx.lineTo(lampX - 5, bulbY - 12);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#fff4ce';
        ctx.beginPath();
        ctx.arc(lampX, bulbY + 5, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const p of this.platforms) {
      const rx = p.x - cameraX;
      if (rx + p.width < -20 || rx > canvasWidth + 20) continue;

      if (p.type === 'bench') {
        const woodGrad = ctx.createLinearGradient(rx, p.y, rx, p.y + p.height);
        woodGrad.addColorStop(0, '#663b1d');
        woodGrad.addColorStop(0.12, '#4a2912');
        woodGrad.addColorStop(1, '#2c1709');
        ctx.fillStyle = woodGrad;
        ctx.fillRect(rx, p.y, p.width, p.height);

        ctx.fillStyle = '#b8862d';
        ctx.fillRect(rx, p.y, p.width, 4);

        ctx.fillStyle = '#d49b42';
        ctx.fillRect(rx, p.y + 4, 8, 16);
        ctx.fillRect(rx + p.width - 8, p.y + 4, 8, 16);

        ctx.strokeStyle = '#221206';
        ctx.lineWidth = 1.5;
        for (let py = p.y + 24; py < p.y + p.height; py += 24) {
          ctx.beginPath();
          ctx.moveTo(rx, py);
          ctx.lineTo(rx + p.width, py);
          ctx.stroke();
        }

        if (p.width >= 180) {
          ctx.fillStyle = '#1e0e06';
          const drawerW = Math.min(120, p.width * 0.4);
          ctx.fillRect(rx + p.width * 0.1, p.y + 20, drawerW, 26);
          ctx.fillStyle = '#c4933b';
          ctx.fillRect(rx + p.width * 0.1 + drawerW / 2 - 12, p.y + 31, 24, 4);
        }
      } else if (p.type === 'plank') {
        ctx.fillStyle = '#563116';
        ctx.fillRect(rx, p.y, p.width, p.height);
        ctx.fillStyle = '#834c22';
        ctx.fillRect(rx, p.y, p.width, 4);
        ctx.strokeStyle = '#7c4c1a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(rx + 15, p.y + p.height);
        ctx.lineTo(rx + 5, p.y + p.height + 25);
        ctx.moveTo(rx + p.width - 15, p.y + p.height);
        ctx.lineTo(rx + p.width - 5, p.y + p.height + 25);
        ctx.stroke();
      } else if (p.type === 'soundboard') {
        const spruceGrad = ctx.createLinearGradient(rx, p.y, rx, p.y + p.height);
        spruceGrad.addColorStop(0, '#a87438');
        spruceGrad.addColorStop(0.5, '#784d1e');
        spruceGrad.addColorStop(1, '#4a2d0d');
        ctx.fillStyle = spruceGrad;
        ctx.fillRect(rx, p.y, p.width, p.height);

        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rx, p.y + 5);
        ctx.lineTo(rx + p.width, p.y + 5);
        ctx.stroke();
      }
    }

    for (const mp of this.movingPlatforms) {
      mp.draw(ctx, cameraX);
    }
    for (const s of this.stroboscopes) {
      s.draw(ctx, cameraX);
    }
    for (const g of this.gears) {
      g.draw(ctx, cameraX);
    }
    for (const b of this.stringBarriers) {
      b.draw(ctx, cameraX);
    }
    for (const h of this.hazards) {
      h.draw(ctx, cameraX);
    }
    for (const cp of this.checkpoints) {
      cp.draw(ctx, cameraX);
    }

    for (const n of this.collectibles) {
      if (n.collected) continue;
      const nx = n.x - cameraX;
      if (nx < -30 || nx > canvasWidth + 30) continue;

      ctx.save();
      ctx.translate(nx, n.y);

      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
      aura.addColorStop(0, 'rgba(255, 235, 140, 0.85)');
      aura.addColorStop(0.5, 'rgba(240, 170, 40, 0.35)');
      aura.addColorStop(1, 'transparent');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffde82';
      ctx.beginPath();
      ctx.arc(-4, 4, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillRect(0, -9, 2.5, 13);
      ctx.beginPath();
      ctx.moveTo(2.5, -9);
      ctx.quadraticCurveTo(8, -8, 6, -3);
      ctx.lineTo(2.5, -5);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    if (this.exitChamber) {
      const ex = this.exitChamber.x - cameraX;
      const ey = this.exitChamber.y;
      const ew = this.exitChamber.width;
      const eh = this.exitChamber.height;

      if (ex > -120 && ex < canvasWidth + 120) {
        ctx.save();
        ctx.translate(ex + ew / 2, ey + eh / 2);

        const pulse = this.exitChamber.strobePulse;
        const chamberGlow = ctx.createRadialGradient(0, 0, 10, 0, 0, 90 + pulse * 25);
        chamberGlow.addColorStop(0, 'rgba(255, 225, 120, 0.7)');
        chamberGlow.addColorStop(0.4, 'rgba(224, 140, 30, 0.3)');
        chamberGlow.addColorStop(1, 'transparent');
        ctx.fillStyle = chamberGlow;
        ctx.beginPath();
        ctx.arc(0, 0, 90 + pulse * 25, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#5c3514';
        ctx.beginPath();
        ctx.arc(0, -10, ew / 2, Math.PI, 0);
        ctx.rect(-ew / 2, -10, ew, eh / 2 + 10);
        ctx.fill();

        ctx.fillStyle = '#1a0b04';
        ctx.beginPath();
        ctx.arc(0, -5, ew / 2 - 8, Math.PI, 0);
        ctx.rect(-ew / 2 + 8, -5, ew - 16, eh / 2 - 5);
        ctx.fill();

        ctx.save();
        ctx.translate(0, -10);
        ctx.rotate(this.exitChamber.ringRotation);
        ctx.strokeStyle = '#ffc857';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.stroke();

        const slits = 12;
        for (let s = 0; s < slits; s++) {
          ctx.rotate((Math.PI * 2) / slits);
          ctx.strokeStyle = s % 2 === 0 ? '#fffae0' : '#d49b42';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(14, 0);
          ctx.lineTo(26, 0);
          ctx.stroke();
        }
        ctx.restore();

        ctx.strokeStyle = '#e6b353';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -10, ew / 2, Math.PI, 0);
        ctx.rect(-ew / 2, -10, ew, eh / 2 + 10);
        ctx.stroke();

        ctx.fillStyle = '#b8862d';
        ctx.fillRect(-35, eh / 2 - 8, 70, 14);
        ctx.fillStyle = '#1a0b04';
        ctx.font = 'bold 8px Cinzel, serif';
        ctx.textAlign = 'center';
        ctx.fillText('STROBOSCOPE', 0, eh / 2 + 2);

        ctx.restore();
      }
    }
  }
}

// ============================================================================
// MAIN GAME CONTROLLER & COMPLETE UI FLOW
// ============================================================================
class Game {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');

    this.width = 1024;
    this.height = 576;

    // Load persistent save
    this.saveData = SaveManager.load();

    // Subsystems
    this.sound = new SoundController(this.saveData.soundEnabled);
    this.input = new InputController();
    this.particles = new ParticleSystem();

    // Level state
    this.currentLevelNum = 1;
    this.level = new LevelRuntime(this.currentLevelNum);
    this.camera = new Camera(this.width, this.height, this.level.width);
    this.player = new Player(this.level.playerStart.x, this.level.playerStart.y);

    // States: 'MENU', 'LEVEL_SELECT', 'INSTRUCTIONS', 'CREDITS', 'PLAYING', 'PAUSED', 'GAME_OVER', 'LEVEL_COMPLETE', 'VICTORY'
    this.state = 'MENU';
    this.score = 0;
    this.scoreAtLevelStart = 0;
    this.levelNotesCollected = 0;
    this.checkpointSaved = false;
    this.victorySparkTimer = 0;
    this.lastTime = 0;

    // UI Bindings
    this.initDOM();
    this.renderLevelSelectCards();
    this.updateSaveUI();

    // Start main loop
    requestAnimationFrame((t) => this.loop(t));
  }

  initDOM() {
    // Main Menu Buttons
    this.btnPlay = document.getElementById('btn-play');
    this.btnLevelSelect = document.getElementById('btn-level-select');
    this.btnInstructions = document.getElementById('btn-instructions');
    this.btnSoundToggle = document.getElementById('btn-sound-toggle');
    this.btnCredits = document.getElementById('btn-credits');

    // Modals & Screens
    this.menuScreen = document.getElementById('menu-screen');
    this.levelSelectScreen = document.getElementById('level-select-screen');
    this.instructionsModal = document.getElementById('instructions-modal');
    this.creditsModal = document.getElementById('credits-modal');
    this.pauseScreen = document.getElementById('pause-screen');
    this.gameOverScreen = document.getElementById('game-over-screen');
    this.levelCompleteScreen = document.getElementById('level-complete-screen');
    this.victoryScreen = document.getElementById('victory-screen');

    // In-game HUD & Ribbons
    this.hudOverlay = document.getElementById('hud-overlay');
    this.controlsRibbon = document.getElementById('controls-ribbon');
    this.touchControls = document.getElementById('touch-controls');
    this.interactionPrompt = document.getElementById('interaction-prompt');
    this.strobeActiveIndicator = document.getElementById('strobe-active-indicator');
    this.strobeTimerSec = document.getElementById('strobe-timer-sec');
    this.checkpointBanner = document.getElementById('checkpoint-banner');
    this.respawnBanner = document.getElementById('respawn-banner');
    this.respawnBannerText = document.getElementById('respawn-banner-text');

    // HUD Value Elements
    this.hudLevelText = document.getElementById('hud-level-text');
    this.checkpointStatusPill = document.getElementById('checkpoint-status-pill');
    this.checkpointStatusText = document.getElementById('checkpoint-status-text');
    this.scoreDisplay = document.getElementById('score-display');
    this.hudHighScore = document.getElementById('hud-high-score');
    this.heartsContainer = document.getElementById('hearts-container');
    this.soundStatusText = document.getElementById('sound-status-text');
    this.pauseSoundStatusText = document.getElementById('pause-sound-status-text');
    this.menuHighScoreDisplay = document.getElementById('menu-high-score-display');

    // Battery & Dash HUD
    this.batteryAMeter = document.getElementById('battery-a-meter');
    this.batteryBMeter = document.getElementById('battery-b-meter');
    this.batteryAVal = document.getElementById('battery-a-val');
    this.batteryBVal = document.getElementById('battery-b-val');
    this.batteryAFill = document.getElementById('battery-a-fill');
    this.batteryBFill = document.getElementById('battery-b-fill');
    this.dashStatusPill = document.getElementById('dash-status-pill');
    this.dashStatusText = document.getElementById('dash-status-text');

    // Pause Buttons
    this.btnHudPause = document.getElementById('hud-pause-btn');
    this.btnResume = document.getElementById('btn-resume');
    this.btnRestart = document.getElementById('btn-restart');
    this.btnPauseInstructions = document.getElementById('btn-pause-instructions');
    this.btnPauseSound = document.getElementById('btn-pause-sound');
    this.btnQuit = document.getElementById('btn-quit');

    // Back / Close Buttons
    this.btnBackFromLevels = document.getElementById('btn-back-from-levels');
    this.btnCloseInstructions = document.getElementById('btn-close-instructions');
    this.btnCloseInstructionsText = document.getElementById('btn-close-instructions-text');
    this.btnCloseCredits = document.getElementById('btn-close-credits');

    // Bind Mobile/Touch Buttons
    this.input.bindTouchButton(document.getElementById('touch-left'), 'left');
    this.input.bindTouchButton(document.getElementById('touch-right'), 'right');
    this.input.bindTouchButton(document.getElementById('touch-jump'), 'jump');
    this.input.bindTouchButton(document.getElementById('touch-dash'), 'dash');
    this.input.bindTouchButton(document.getElementById('touch-interact'), 'interact');

    // Game Over Buttons
    this.btnGameoverRestart = document.getElementById('btn-gameover-restart');
    this.btnGameoverLevelSelect = document.getElementById('btn-gameover-level-select');
    this.btnGameoverMenu = document.getElementById('btn-gameover-menu');
    this.gameoverLevelName = document.getElementById('gameover-level-name');
    this.gameoverScore = document.getElementById('gameover-score');

    // Level Complete Screen Elements & Buttons
    this.lcTitleText = document.getElementById('lc-title-text');
    this.lcSubText = document.getElementById('lc-sub-text');
    this.lcLevelName = document.getElementById('lc-level-name');
    this.lcScoreVal = document.getElementById('lc-score-val');
    this.lcNotesVal = document.getElementById('lc-notes-val');
    this.lcHeartsVal = document.getElementById('lc-hearts-val');
    this.btnLcNext = document.getElementById('btn-lc-next');
    this.btnLcNextText = document.getElementById('btn-lc-next-text');
    this.btnLcReplay = document.getElementById('btn-lc-replay');
    this.btnLcLevels = document.getElementById('btn-lc-levels');
    this.btnLcMenu = document.getElementById('btn-lc-menu');

    // Final Victory Screen Elements & Buttons
    this.victoryFinalScore = document.getElementById('victory-final-score');
    this.victoryTotalNotes = document.getElementById('victory-total-notes');
    this.btnVictoryReplayAll = document.getElementById('btn-victory-replay-all');
    this.btnVictoryLevelSelect = document.getElementById('btn-victory-level-select');
    this.btnVictoryMenu = document.getElementById('btn-victory-menu');

    // Wire Main Menu Listeners
    this.btnPlay.addEventListener('click', () => {
      this.sound.playClick();
      const highest = Math.max(...this.saveData.unlockedLevels);
      this.startLevel(highest, true);
    });

    this.btnLevelSelect.addEventListener('click', () => {
      this.sound.playClick();
      this.openLevelSelect();
    });

    this.btnInstructions.addEventListener('click', () => {
      this.sound.playClick();
      this.btnCloseInstructionsText.textContent = 'RETURN TO MENU';
      this.instructionsModal.classList.remove('hidden');
    });

    this.btnCredits.addEventListener('click', () => {
      this.sound.playClick();
      this.creditsModal.classList.remove('hidden');
    });

    const toggleSoundHandler = () => {
      const state = this.sound.toggle();
      this.saveData.soundEnabled = state;
      SaveManager.save(this.saveData);
      const txt = state ? 'ON' : 'OFF';
      this.soundStatusText.textContent = txt;
      this.pauseSoundStatusText.textContent = txt;
      this.sound.playClick();
    };

    this.btnSoundToggle.addEventListener('click', toggleSoundHandler);
    this.btnPauseSound.addEventListener('click', toggleSoundHandler);

    // Modal Back Listeners
    this.btnBackFromLevels.addEventListener('click', () => {
      this.sound.playClick();
      this.levelSelectScreen.classList.add('hidden');
      this.menuScreen.classList.remove('hidden');
      this.state = 'MENU';
    });

    this.btnCloseInstructions.addEventListener('click', () => {
      this.sound.playClick();
      this.instructionsModal.classList.add('hidden');
      if (this.state === 'PAUSED') {
        this.pauseScreen.classList.remove('hidden');
      }
    });

    this.btnCloseCredits.addEventListener('click', () => {
      this.sound.playClick();
      this.creditsModal.classList.add('hidden');
    });

    // In-game Pause Listeners
    this.btnHudPause.addEventListener('click', () => {
      if (this.state === 'PLAYING') {
        this.sound.playClick();
        this.togglePause();
      }
    });

    this.btnResume.addEventListener('click', () => {
      this.sound.playClick();
      this.togglePause();
    });

    this.btnRestart.addEventListener('click', () => {
      this.sound.playClick();
      this.startLevel(this.currentLevelNum, false, true);
    });

    this.btnPauseInstructions.addEventListener('click', () => {
      this.sound.playClick();
      this.btnCloseInstructionsText.textContent = 'RETURN TO PAUSE';
      this.pauseScreen.classList.add('hidden');
      this.instructionsModal.classList.remove('hidden');
    });

    this.btnQuit.addEventListener('click', () => {
      this.sound.playClick();
      this.returnToMenu();
    });

    // Game Over Listeners
    this.btnGameoverRestart.addEventListener('click', () => {
      this.sound.playClick();
      this.startLevel(this.currentLevelNum, false, true);
    });

    this.btnGameoverLevelSelect.addEventListener('click', () => {
      this.sound.playClick();
      this.openLevelSelect();
    });

    this.btnGameoverMenu.addEventListener('click', () => {
      this.sound.playClick();
      this.returnToMenu();
    });

    // Level Complete Listeners
    this.btnLcNext.addEventListener('click', () => {
      this.sound.playClick();
      if (this.currentLevelNum < 3) {
        this.startLevel(this.currentLevelNum + 1, false, false);
      } else {
        this.showFinalVictory();
      }
    });

    this.btnLcReplay.addEventListener('click', () => {
      this.sound.playClick();
      this.startLevel(this.currentLevelNum, false, true);
    });

    this.btnLcLevels.addEventListener('click', () => {
      this.sound.playClick();
      this.openLevelSelect();
    });

    this.btnLcMenu.addEventListener('click', () => {
      this.sound.playClick();
      this.returnToMenu();
    });

    // Final Victory Listeners
    this.btnVictoryReplayAll.addEventListener('click', () => {
      this.sound.playClick();
      this.startLevel(1, true);
    });

    this.btnVictoryLevelSelect.addEventListener('click', () => {
      this.sound.playClick();
      this.openLevelSelect();
    });

    this.btnVictoryMenu.addEventListener('click', () => {
      this.sound.playClick();
      this.returnToMenu();
    });
  }

  updateSaveUI() {
    this.hudHighScore.textContent = String(this.saveData.highScore).padStart(4, '0');
    const unlockedCount = this.saveData.unlockedLevels.length;
    this.menuHighScoreDisplay.textContent = `HIGH SCORE: ${String(this.saveData.highScore).padStart(4, '0')} • UNLOCKED: ${unlockedCount}/3 WORKSHOPS`;
    const soundTxt = this.saveData.soundEnabled ? 'ON' : 'OFF';
    this.soundStatusText.textContent = soundTxt;
    this.pauseSoundStatusText.textContent = soundTxt;
  }

  renderLevelSelectCards() {
    const cards = [
      { id: 1, elem: document.getElementById('card-level-1') },
      { id: 2, elem: document.getElementById('card-level-2') },
      { id: 3, elem: document.getElementById('card-level-3') }
    ];

    cards.forEach((c) => {
      const isUnlocked = this.saveData.unlockedLevels.includes(c.id);
      const isCompleted = this.saveData.levelsCompleted.includes(c.id);
      const btn = c.elem.querySelector('.card-play-btn');

      if (isUnlocked) {
        c.elem.classList.remove('locked');
        c.elem.classList.add('unlocked');
        btn.disabled = false;
        btn.textContent = isCompleted ? 'REPLAY WORKSHOP' : 'ENTER WORKSHOP';
        btn.onclick = () => {
          this.sound.playClick();
          this.startLevel(c.id, true, false);
        };
      } else {
        c.elem.classList.remove('unlocked');
        c.elem.classList.add('locked');
        btn.disabled = true;
        btn.textContent = '🔒 LOCKED';
        btn.onclick = null;
      }
    });
  }

  openLevelSelect() {
    this.hideAllOverlays();
    this.renderLevelSelectCards();
    this.levelSelectScreen.classList.remove('hidden');
    this.state = 'LEVEL_SELECT';
  }

  hideAllOverlays() {
    this.menuScreen.classList.add('hidden');
    this.levelSelectScreen.classList.add('hidden');
    this.instructionsModal.classList.add('hidden');
    this.creditsModal.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.gameOverScreen.classList.add('hidden');
    this.levelCompleteScreen.classList.add('hidden');
    this.victoryScreen.classList.add('hidden');
    this.interactionPrompt.classList.add('hidden');
    this.strobeActiveIndicator.classList.add('hidden');
  }

  startLevel(levelNum, resetScore = false, isRestart = false) {
    this.currentLevelNum = levelNum;
    this.level = new LevelRuntime(this.currentLevelNum);
    this.camera.levelWidth = this.level.width;
    this.camera.reset();
    this.player = new Player(this.level.playerStart.x, this.level.playerStart.y);

    if (resetScore) {
      this.score = 0;
      this.scoreAtLevelStart = 0;
    } else if (isRestart) {
      this.score = this.scoreAtLevelStart;
    } else {
      this.scoreAtLevelStart = this.score;
    }

    this.levelNotesCollected = 0;
    this.checkpointSaved = false;
    this.particles.particles = [];

    this.hudLevelText.textContent = this.level.title;
    this.updateHUD();
    this.hideAllOverlays();

    this.hudOverlay.classList.remove('hidden');
    this.controlsRibbon.classList.remove('hidden');
    if (this.touchControls) this.touchControls.classList.remove('hidden');

    this.state = 'PLAYING';
    this.input.reset();
  }

  returnToMenu() {
    this.state = 'MENU';
    this.hideAllOverlays();
    this.hudOverlay.classList.add('hidden');
    this.controlsRibbon.classList.add('hidden');
    if (this.touchControls) this.touchControls.classList.add('hidden');
    this.menuScreen.classList.remove('hidden');
    this.updateSaveUI();
    this.input.reset();
  }

  togglePause() {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.input.reset();
      this.pauseScreen.classList.remove('hidden');
      this.interactionPrompt.classList.add('hidden');
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.input.reset();
      this.instructionsModal.classList.add('hidden');
      this.pauseScreen.classList.add('hidden');
    }
  }

  triggerGameOver() {
    if (this.state !== 'PLAYING') return;
    this.state = 'GAME_OVER';
    this.input.reset();
    this.sound.playGameOver();
    this.gameoverLevelName.textContent = this.level.title;
    this.gameoverScore.textContent = String(this.score).padStart(4, '0');
    this.hideAllOverlays();
    this.gameOverScreen.classList.remove('hidden');
  }

  triggerLevelComplete() {
    if (this.state !== 'PLAYING') return;
    this.state = 'LEVEL_COMPLETE';
    this.input.reset();

    if (this.currentLevelNum < 3) {
      this.sound.playLevelComplete();
    } else {
      this.sound.playVictory();
    }

    // Record progress safely (prevents duplicate note inflation)
    SaveManager.recordLevelCompletion(this.saveData, this.currentLevelNum, this.score, this.levelNotesCollected);
    this.updateSaveUI();

    const levelEarned = Math.max(0, this.score - this.scoreAtLevelStart);

    // Populate Level Complete modal
    this.lcLevelName.textContent = this.level.title;
    this.lcScoreVal.textContent = `${levelEarned} (Total: ${this.score})`;
    this.lcNotesVal.textContent = `${this.levelNotesCollected} / ${this.level.collectibles.length}`;
    this.lcHeartsVal.textContent = `${this.player.health} / 3`;

    if (this.currentLevelNum === 1) {
      this.lcTitleText.textContent = 'WORKSHOP 1 CALIBRATED!';
      this.lcSubText.textContent = 'Stroboscope resonance mastered. The Mechanical Workshop awaits.';
      this.btnLcNextText.textContent = 'PROCEED TO LEVEL 2';
    } else if (this.currentLevelNum === 2) {
      this.lcTitleText.textContent = 'WORKSHOP 2 HARMONISED!';
      this.lcSubText.textContent = 'Cables, falling rosin, and dissonant strings tuned into pure pitch.';
      this.btnLcNextText.textContent = 'PROCEED TO LEVEL 3';
    } else {
      this.lcTitleText.textContent = 'GRAND CONCERT TUNED!';
      this.lcSubText.textContent = 'All three acoustic mechanical workshops have reached celestial harmony.';
      this.btnLcNextText.textContent = 'VIEW GRAND VICTORY';
    }

    this.hideAllOverlays();
    this.levelCompleteScreen.classList.remove('hidden');
    this.particles.emitSparks(this.player.x + this.player.width / 2, this.player.y, 30);
  }

  showFinalVictory() {
    this.state = 'VICTORY';
    this.sound.playVictory();

    this.victoryFinalScore.textContent = String(this.score).padStart(4, '0');
    this.victoryTotalNotes.textContent = `${this.saveData.totalNotesCollected} / 39 NOTES`;

    this.hideAllOverlays();
    this.victoryScreen.classList.remove('hidden');
    this.particles.emitSparks(512, 288, 50, '#ffea78');
  }

  showBanner(element, text = null) {
    if (text && element.querySelector('span')) {
      element.querySelector('span').textContent = text;
    }
    element.classList.remove('hidden');
    element.style.animation = 'none';
    void element.offsetWidth;
    element.style.animation = 'bannerFade 2.6s forwards ease-in-out';
  }

  updateHUD() {
    this.scoreDisplay.textContent = String(this.score).padStart(4, '0');
    if (this.score > this.saveData.highScore) {
      this.saveData.highScore = this.score;
      SaveManager.save(this.saveData);
    }
    this.hudHighScore.textContent = String(this.saveData.highScore).padStart(4, '0');

    // Hearts
    const hearts = this.heartsContainer.querySelectorAll('.heart');
    hearts.forEach((h, idx) => {
      if (idx < this.player.health) {
        h.classList.add('active');
      } else {
        h.classList.remove('active');
      }
    });

    // Batteries
    const batA = Math.round(this.player.batteryA);
    const batB = Math.round(this.player.batteryB);
    this.batteryAVal.textContent = `${batA}%`;
    this.batteryBVal.textContent = `${batB}%`;
    this.batteryAFill.style.width = `${batA}%`;
    this.batteryBFill.style.width = `${batB}%`;

    if (batA < 20) {
      this.batteryAMeter.classList.add('low-energy');
    } else {
      this.batteryAMeter.classList.remove('low-energy');
    }

    if (batB < 20) {
      this.batteryBMeter.classList.add('low-energy');
    } else {
      this.batteryBMeter.classList.remove('low-energy');
    }

    // Dash availability pill
    const dashStatus = this.player.getDashStatus();
    this.dashStatusPill.className = 'dash-status-pill';
    if (dashStatus === 'READY') {
      this.dashStatusText.textContent = 'DASH READY';
    } else if (dashStatus === 'COOLDOWN') {
      this.dashStatusPill.classList.add('cooldown');
      this.dashStatusText.textContent = 'RECHARGING';
    } else {
      this.dashStatusPill.classList.add('locked');
      this.dashStatusText.textContent = 'LOW BATTERY';
    }

    // Checkpoint HUD pill
    if (this.checkpointStatusPill) {
      if (this.checkpointSaved) {
        this.checkpointStatusPill.classList.add('saved');
        this.checkpointStatusText.textContent = 'CP: SAVED';
      } else {
        this.checkpointStatusPill.classList.remove('saved');
        this.checkpointStatusText.textContent = 'CP: START';
      }
    }
  }

  handleInteractions() {
    let nearestStrobe = null;
    let minDistance = Infinity;

    for (const s of this.level.stroboscopes) {
      if (s.isPlayerInRange(this.player)) {
        const dist = Math.hypot(
          (this.player.x + this.player.width / 2) - (s.x + s.width / 2),
          (this.player.y + this.player.height / 2) - (s.y + s.height / 2)
        );
        if (dist < minDistance) {
          minDistance = dist;
          nearestStrobe = s;
        }
      }
    }

    if (nearestStrobe) {
      const screenX = nearestStrobe.x - this.camera.x + nearestStrobe.width / 2;
      const screenY = nearestStrobe.y - 10;

      this.interactionPrompt.style.left = `${(screenX / this.width) * 100}%`;
      this.interactionPrompt.style.top = `${(screenY / this.height) * 100}%`;
      this.interactionPrompt.classList.remove('hidden');

      if (this.input.consumeInteractPress()) {
        nearestStrobe.activate(this.sound, this.particles);
      }
    } else {
      this.interactionPrompt.classList.add('hidden');
    }

    const activeStrobe = this.level.stroboscopes.find((s) => s.activeTimer > 0);
    if (activeStrobe) {
      this.strobeActiveIndicator.classList.remove('hidden');
      this.strobeTimerSec.textContent = `${activeStrobe.activeTimer.toFixed(1)}s`;
    } else {
      this.strobeActiveIndicator.classList.add('hidden');
    }
  }

  handleHazardCollisions() {
    // 1. Spinning Active Gears
    for (const g of this.level.gears) {
      if (g.checkPlayerHazard(this.player)) {
        if (this.player.takeDamage(this.sound)) {
          this.showBanner(this.respawnBanner, '⚠ Clockwork Cog Impact! -1 Vitality');
          this.updateHUD();
        }
      }
    }

    // 2. Dissonant String Barriers
    for (const b of this.level.stringBarriers) {
      if (b.checkCollision(this.player)) {
        if (this.player.vx > 0) {
          this.player.x = b.x - this.player.width;
          this.player.vx = -120;
        } else if (this.player.vx < 0) {
          this.player.x = b.x + b.width;
          this.player.vx = 120;
        }
        if (this.player.takeDamage(this.sound)) {
          this.showBanner(this.respawnBanner, '♫ Dissonant String Repulsion! -1 Vitality');
          this.updateHUD();
        }
      }
    }

    // 3. Falling into Bottomless Pit
    if (this.player.y > this.height + 40) {
      this.player.takeDamage(this.sound);
      this.showBanner(this.respawnBanner, '⚠ Chasm Fall! Respawning at checkpoint...');
      this.updateHUD();

      if (this.player.health <= 0) {
        this.triggerGameOver();
        return;
      } else {
        this.player.respawnAtCheckpoint(false);
      }
    }

    // Zero Health Check
    if (this.player.health <= 0) {
      this.triggerGameOver();
    }
  }

  checkCheckpoints() {
    for (const cp of this.level.checkpoints) {
      if (cp.checkActivation(this.player, this.sound, this.particles)) {
        this.checkpointSaved = true;
        this.showBanner(this.checkpointBanner, '⚙ CHECKPOINT CALIBRATED: Respawn Position Saved!');
        this.updateHUD();
      }
    }
  }

  checkCollectibles() {
    for (const n of this.level.collectibles) {
      if (!n.collected) {
        const dx = (this.player.x + this.player.width / 2) - n.x;
        const dy = (this.player.y + this.player.height / 2) - n.y;
        const dist = Math.hypot(dx, dy);

        if (dist < n.radius + this.player.width / 2) {
          n.collected = true;
          this.score += 10;
          this.levelNotesCollected += 1;
          this.updateHUD();
          this.sound.playCollectNote(n.noteIndex);
          this.particles.emitSparks(n.x, n.y, 8);
        }
      }
    }
  }

  checkExit() {
    const exit = this.level.exitChamber;
    if (!exit) return;

    if (
      this.player.x + this.player.width > exit.x &&
      this.player.x < exit.x + exit.width &&
      this.player.y + this.player.height > exit.y &&
      this.player.y < exit.y + exit.height
    ) {
      this.triggerLevelComplete();
    }
  }

  update(dt) {
    if (this.input.consumePauseTrigger()) {
      if (!this.instructionsModal.classList.contains('hidden')) {
        this.instructionsModal.classList.add('hidden');
        if (this.state === 'PAUSED') {
          this.pauseScreen.classList.remove('hidden');
        }
        return;
      }
      if (!this.creditsModal.classList.contains('hidden')) {
        this.creditsModal.classList.add('hidden');
        return;
      }
      if (this.state === 'LEVEL_SELECT') {
        this.returnToMenu();
        return;
      }
      if (this.state === 'PLAYING' || this.state === 'PAUSED') {
        this.togglePause();
      }
    }

    if (this.state === 'PLAYING') {
      const frozenPlatforms = this.level.getActiveFrozenPlatforms();
      const currentPlatforms = [...this.level.platforms, ...frozenPlatforms];

      this.player.update(
        dt,
        this.input,
        currentPlatforms,
        this.level.movingPlatforms,
        this.sound,
        this.particles,
        this.level.width
      );

      this.level.update(dt, this.player, this.sound, this.particles);
      this.particles.update(dt);
      this.camera.follow(this.player.x, dt);

      this.handleInteractions();
      this.handleHazardCollisions();
      this.checkCheckpoints();
      this.checkCollectibles();
      this.checkExit();
      this.updateHUD();
    } else if (this.state === 'MENU' || this.state === 'LEVEL_SELECT') {
      this.level.updateAmbient(dt * 0.4);
    } else if (this.state === 'LEVEL_COMPLETE' || this.state === 'VICTORY') {
      this.level.updateAmbient(dt * 0.4);
      this.particles.update(dt);
      if (this.state === 'VICTORY') {
        this.victorySparkTimer += dt;
        if (this.victorySparkTimer >= 0.45) {
          this.victorySparkTimer = 0;
          const rx = this.camera.x + 120 + Math.random() * (this.width - 240);
          const ry = 80 + Math.random() * (this.height - 220);
          this.particles.emitSparks(rx, ry, 14, '#ffea78');
        }
      }
    }
    // Note: when this.state === 'PAUSED' or 'GAME_OVER', all timers, gears, hazards, and player movement remain completely frozen!
  }

  render() {
    this.ctx.clearRect(0, 0, this.width, this.height);
    const camX = this.camera.x;

    this.level.drawParallaxFar(this.ctx, camX, this.width, this.height);
    this.level.drawParallaxMid(this.ctx, camX, this.width, this.height);
    this.level.drawPlatformsAndProps(this.ctx, camX, this.width, this.height);
    this.particles.draw(this.ctx, camX);

    if (this.state === 'PLAYING' || this.state === 'PAUSED') {
      this.player.draw(this.ctx, camX);
    }

    const vignette = this.ctx.createRadialGradient(
      this.width / 2, this.height / 2, this.width * 0.35,
      this.width / 2, this.height / 2, this.width * 0.65
    );
    vignette.addColorStop(0, 'transparent');
    vignette.addColorStop(1, 'rgba(12, 6, 3, 0.45)');
    this.ctx.fillStyle = vignette;
    this.ctx.fillRect(0, 0, this.width, this.height);
  }

  loop(currentTime) {
    if (!this.lastTime) this.lastTime = currentTime;
    const dt = Math.min((currentTime - this.lastTime) / 1000, 0.1);
    this.lastTime = currentTime;

    this.update(dt);
    this.render();

    requestAnimationFrame((t) => this.loop(t));
  }
}

// Start game instance on load
window.addEventListener('DOMContentLoaded', () => {
  window.gameInstance = new Game();
});
