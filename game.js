/**
 * Tree Climber - Forest Environment & Player Character
 */

class SoundFX {
    constructor() {
        this.ctx = null;
        this.musicInterval = null;
        this.noteIndex = 0;
        this.sfxEnabled = true;
        this.musicEnabled = true;
    }

    ensureContext() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.ctx = new AudioCtx();
            }
        }
        if (this.ctx && this.ctx.state === "suspended") {
            this.ctx.resume().catch(() => {});
        }
        return this.ctx;
    }

    playCreak() {
        const ctx = this.ensureContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.18);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.2);
    }

    playCollapse() {
        const ctx = this.ensureContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.28);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.3);
    }

    playJump() {
        const ctx = this.ensureContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.12);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.13);
    }

    playClick() {
        if (!this.sfxEnabled) return;
        const ctx = this.ensureContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(720, now + 0.06);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.07);
    }

    startMusic() {
        if (!this.musicEnabled || this.musicInterval) return;
        const notes = [261.63, 329.63, 392.0, 440.0, 392.0, 329.63];
        this.musicInterval = setInterval(() => {
            const ctx = this.ensureContext();
            if (!ctx || ctx.state !== "running") return;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(notes[this.noteIndex % notes.length], now);
            this.noteIndex += 1;
            gain.gain.setValueAtTime(0.025, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.46);
        }, 550);
    }

    stopMusic() {
        if (this.musicInterval) {
            clearInterval(this.musicInterval);
            this.musicInterval = null;
        }
    }
}

class Player {
    constructor(game) {
        this.game = game;
        this.width = 38;
        this.height = 54;
        this.x = 0;
        this.y = 0;
        this.vx = 0;
        this.vy = 0;

        this.speed = 260;
        this.accel = 1800;
        this.friction = 1600;
        this.climbSpeed = 185;
        this.jumpForce = -560;
        this.gravity = 1320;

        this.facing = 1; // 1 = right, -1 = left
        this.onGround = false;
        this.isClimbing = false;
        this.state = "idle"; // idle | climbing | jumping | falling
        this.animTime = 0;
        this.knockbackTimer = 0;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.landingTimer = 0;
    }

    placeOnStartBranch(branches) {
        const startBranch = branches[0];
        if (startBranch) {
            this.x = startBranch.x + startBranch.width * 0.5;
            this.y = startBranch.y;
            this.onGround = true;
        } else if (this.currentLevel === 4) {
            skyGrad.addColorStop(0, "#13294b");
            skyGrad.addColorStop(0.42, "#2c5282");
            skyGrad.addColorStop(0.78, "#d97757");
            skyGrad.addColorStop(1, "#f6ad55");
        } else {
            this.x = this.game.width / 2;
            this.y = this.game.getGroundY();
            this.onGround = true;
        }
        this.vx = 0;
        this.vy = 0;
        this.isClimbing = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.state = "idle";
    }

    update(dt, input, branches, trunkBounds, groundY) {
        this.animTime += dt;
        const wasOnGround = this.onGround;
        if (this.landingTimer > 0) {
            this.landingTimer = Math.max(0, this.landingTimer - dt);
        }
        if (this.knockbackTimer > 0) {
            this.knockbackTimer = Math.max(0, this.knockbackTimer - dt);
        }
        if (this.onGround) {
            this.coyoteTimer = 0.12;
        } else if (this.coyoteTimer > 0) {
            this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
        }
        if (input.jumpPressed) {
            this.jumpBufferTimer = 0.14;
        } else if (this.jumpBufferTimer > 0) {
            this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
        }

        const moveLeft = input.left;
        const moveRight = input.right;
        const moveUp = input.up;
        const moveDown = input.down;

        const nearTrunk =
            this.x >= trunkBounds.left - 12 &&
            this.x <= trunkBounds.right + 12;

        // Enter climbing state when pressing up/down near the central trunk
        if (nearTrunk && (moveUp || moveDown) && !this.isClimbing) {
            if (moveUp || !this.onGround) {
                this.isClimbing = true;
                this.onGround = false;
                this.vy = 0;
            }
        }

        // Horizontal movement with smooth acceleration/deceleration
        const maxSpeed = this.speed * (this.isClimbing ? 0.55 : 1);
        if (moveLeft && !moveRight) {
            this.vx = Math.max(-maxSpeed, this.vx - this.accel * dt);
            this.facing = -1;
        } else if (moveRight && !moveLeft) {
            this.vx = Math.min(maxSpeed, this.vx + this.accel * dt);
            this.facing = 1;
        } else if (this.currentLevel === 4) {
            skyGrad.addColorStop(0, "#13294b");
            skyGrad.addColorStop(0.42, "#2c5282");
            skyGrad.addColorStop(0.78, "#d97757");
            skyGrad.addColorStop(1, "#f6ad55");
        } else {
            if (this.vx > 0) {
                this.vx = Math.max(0, this.vx - this.friction * dt);
            } else if (this.vx < 0) {
                this.vx = Math.min(0, this.vx + this.friction * dt);
            }
        }

        if (this.isClimbing) {
            if (!nearTrunk) {
                this.isClimbing = false;
            } else {
                if (moveUp && !moveDown) {
                    this.vy = -this.climbSpeed;
                } else if (moveDown && !moveUp) {
                    this.vy = this.climbSpeed;
                } else {
                    this.vy = 0;
                }

                if (this.jumpBufferTimer > 0) {
                    this.isClimbing = false;
                    this.vy = this.jumpForce;
                    this.jumpBufferTimer = 0;
                    this.coyoteTimer = 0;
                    this.game.sfx.playJump();
                }
            }
        } else {
            // Jump from branch, ground, or within coyote time
            if (this.jumpBufferTimer > 0 && (this.onGround || this.coyoteTimer > 0)) {
                this.vy = this.jumpForce;
                this.onGround = false;
                this.coyoteTimer = 0;
                this.jumpBufferTimer = 0;
                this.game.sfx.playJump();
            }

            // Apply gravity
            this.vy += this.gravity * dt;
        }

        const prevX = this.x;
        const prevY = this.y;
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        // Horizontal screen collision boundaries
        const halfW = this.width / 2;
        if (this.x < halfW) {
            this.x = halfW;
            this.vx = 0;
        } else if (this.x > this.game.width - halfW) {
            this.x = this.game.width - halfW;
            this.vx = 0;
        }

        // Prevent passing through the central tree trunk when not climbing
        if (!this.isClimbing) {
            const trunkLeft = trunkBounds.left - halfW * 0.65;
            const trunkRight = trunkBounds.right + halfW * 0.65;
            if (prevX <= trunkLeft && this.x > trunkLeft) {
                this.x = trunkLeft;
                this.vx = 0;
            } else if (prevX >= trunkRight && this.x < trunkRight) {
                this.x = trunkRight;
                this.vx = 0;
            }
        }

        // Branch & ground collision when not climbing
        this.onGround = false;
        if (!this.isClimbing && this.vy >= 0) {
            for (const branch of branches) {
                if (branch.state === "collapsed" || branch.isHidden) continue;

                const withinX =
                    this.x + halfW * 0.6 >= branch.x &&
                    this.x - halfW * 0.6 <= branch.x + branch.width;
                const crossedTop = prevY <= branch.y + 8 && this.y >= branch.y - 1;

                if (withinX && crossedTop) {
                    this.y = branch.y;
                    this.vy = 0;
                    this.onGround = true;

                    if (branch.type === "unstable" && branch.state === "intact") {
                        branch.state = "shaking";
                        this.game.sfx.playCreak();
                    }
                    break;
                }
            }
        }

        if (this.y >= groundY) {
            this.y = groundY;
            this.vy = 0;
            this.onGround = true;
            this.isClimbing = false;
        }

        if (this.onGround && !wasOnGround) {
            this.landingTimer = 0.12;
        }

        // Determine animation state
        if (this.isClimbing) {
            this.state = "climbing";
        } else if (!this.onGround) {
            this.state = this.vy < 0 ? "jumping" : "falling";
        } else if (this.currentLevel === 4) {
            skyGrad.addColorStop(0, "#13294b");
            skyGrad.addColorStop(0.42, "#2c5282");
            skyGrad.addColorStop(0.78, "#d97757");
            skyGrad.addColorStop(1, "#f6ad55");
        } else {
            this.state = "idle";
        }
    }

    render(ctx) {
        ctx.save();
        if (this.knockbackTimer > 0 && Math.floor(this.knockbackTimer * 16) % 2 === 0) {
            ctx.globalAlpha = 0.45;
        }
        ctx.translate(this.x, this.y);
        ctx.scale(this.facing, 1);

        const t = this.animTime;
        const isMoving = Math.abs(this.vx) > 5;
        const isClimbingMoving = this.state === "climbing" && (Math.abs(this.vy) > 5 || isMoving);

        let bodyBob = 0;
        let leftArmAngle = 0.25;
        let rightArmAngle = -0.25;
        let leftLegOffset = 0;
        let rightLegOffset = 0;

        if (this.state === "idle") {
            bodyBob = Math.sin(t * 3.2) * 1.8 + (this.landingTimer > 0 ? 3.5 : 0);
            if (isMoving) {
                leftLegOffset = Math.sin(t * 14) * 5;
                rightLegOffset = -Math.sin(t * 14) * 5;
                leftArmAngle = Math.sin(t * 14) * 0.45;
                rightArmAngle = -Math.sin(t * 14) * 0.45;
            }
        } else if (this.state === "climbing") {
            const cycle = isClimbingMoving ? t * 10 : 0;
            bodyBob = Math.sin(cycle) * 2;
            leftArmAngle = -2.2 + Math.sin(cycle) * 0.55;
            rightArmAngle = -2.2 - Math.sin(cycle) * 0.55;
            leftLegOffset = Math.sin(cycle) * 6;
            rightLegOffset = -Math.sin(cycle) * 6;
        } else if (this.state === "jumping") {
            bodyBob = -2;
            leftArmAngle = -2.5;
            rightArmAngle = -2.1;
            leftLegOffset = -4;
            rightLegOffset = 2;
        } else if (this.state === "falling") {
            bodyBob = Math.sin(t * 12) * 1.5;
            leftArmAngle = -2.7 + Math.sin(t * 14) * 0.2;
            rightArmAngle = -2.7 - Math.sin(t * 14) * 0.2;
            leftLegOffset = Math.sin(t * 14) * 4;
            rightLegOffset = -Math.sin(t * 14) * 4;
        }

        // Ground/branch contact shadow
        if (this.onGround) {
            ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
            ctx.beginPath();
            ctx.ellipse(0, 0, 16, 5, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.translate(0, bodyBob);

        // Backpack
        ctx.fillStyle = "#8c5828";
        ctx.strokeStyle = "#4a2c11";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-16, -38, 12, 20, 4);
        ctx.fill();
        ctx.stroke();

        // Legs & Boots
        ctx.fillStyle = "#334e68";
        ctx.fillRect(-9, -18 + leftLegOffset, 7, 13);
        ctx.fillRect(2, -18 + rightLegOffset, 7, 13);

        ctx.fillStyle = "#5c3317";
        ctx.beginPath();
        ctx.roundRect(-10, -7 + leftLegOffset, 9, 7, 2);
        ctx.roundRect(2, -7 + rightLegOffset, 9, 7, 2);
        ctx.fill();

        // Explorer Tunic (Torso)
        ctx.fillStyle = "#4f9d45";
        ctx.strokeStyle = "#244d1f";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-11, -38, 22, 22, 6);
        ctx.fill();
        ctx.stroke();

        // Belt
        ctx.fillStyle = "#6e3f1d";
        ctx.fillRect(-11, -22, 22, 4);
        ctx.fillStyle = "#f2c94c";
        ctx.fillRect(-2, -22, 5, 4);

        // Left Arm
        this.drawArm(ctx, -10, -34, leftArmAngle);

        // Head
        ctx.fillStyle = "#f7cba4";
        ctx.strokeStyle = "#7a4f2b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -47, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Eyes
        ctx.fillStyle = "#1f2933";
        ctx.beginPath();
        ctx.arc(4, -48, 1.8, 0, Math.PI * 2);
        ctx.arc(9, -48, 1.8, 0, Math.PI * 2);
        ctx.fill();

        // Smile
        ctx.strokeStyle = "#7a4f2b";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(6, -44, 3, 0.1, Math.PI - 0.2);
        ctx.stroke();

        // Explorer Cap / Bandana
        ctx.fillStyle = "#d9534f";
        ctx.beginPath();
        ctx.arc(0, -50, 11.5, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(-12, -52, 24, 4);

        // Leaf feather on cap
        ctx.fillStyle = "#8bc34a";
        ctx.beginPath();
        ctx.ellipse(-6, -57, 6, 3, -0.5, 0, Math.PI * 2);
        ctx.fill();

        // Right Arm (in front)
        this.drawArm(ctx, 10, -34, rightArmAngle);

        ctx.restore();
    }

    drawArm(ctx, x, y, angle) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.fillStyle = "#4f9d45";
        ctx.strokeStyle = "#244d1f";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(-3, 0, 6, 15, 3);
        ctx.fill();
        ctx.stroke();

        // Glove
        ctx.fillStyle = "#e0a96d";
        ctx.beginPath();
        ctx.arc(0, 16, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

class TreeClimberGame {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) {
            throw new Error(`Canvas element with id "${canvasId}" not found.`);
        }

        this.ctx = this.canvas.getContext("2d");
        this.width = 0;
        this.height = 0;
        this.dpr = 1;
        this.lastTime = 0;
        this.elapsedTime = 0;
        this.isRunning = false;
        this.cameraY = 0;

        this.gameState = "MENU"; // MENU | LEVEL_SELECT | PLAYING | PAUSED | GAMEOVER | VICTORY
        this.currentLevel = 1;
        this.unlockedLevel = this.loadUnlockedLevel();
        this.levelTargets = { 1: 400, 2: 750, 3: 1100, 4: 1500 };
        this.score = 0;
        this.bonusScore = 0;
        this.health = 100;
        this.maxHealth = 100;
        this.lives = 3;
        this.failedAttempts = 0;
        this.obstaclesAvoided = 0;
        this.playTime = 0;
        this.countdownTime = 90;
        this.startY = 0;
        this.maxHeightClimbed = 0;

        this.tutorialStep = 0;
        this.tutorialSteps = [
            {
                title: "1. Movement",
                keys: ["←", "→", "A", "D"],
                desc: "Use the Left and Right Arrow keys (or A and D) to walk smoothly across branches and position your jumps."
            },
            {
                title: "2. Jumping",
                keys: ["SPACE"],
                desc: "Press Spacebar to leap into the air. You can jump again immediately after landing on any branch!"
            },
            {
                title: "3. Branch Climbing",
                keys: ["↑", "↓", "W", "S"],
                desc: "Approach the central tree trunk and press Up / Down (or W / S) to climb, or jump between branches."
            },
            {
                title: "4. Unstable Branches",
                keys: ["! WATCH OUT !"],
                desc: "Dry amber branches shake and crack when you land on them. Jump away quickly before they collapse!"
            },
            {
                title: "5. Avoiding Obstacles",
                keys: ["TIMING", "DODGE"],
                desc: "Watch for warning markers! Jump over squirrels and snakes, and dodge flying birds and falling debris."
            }
        ];
        this.tutorialCanvas = document.getElementById("tutorialCanvas");
        this.tutorialCtx = this.tutorialCanvas ? this.tutorialCanvas.getContext("2d") : null;

        this.ui = {
            hud: document.getElementById("hud"),
            hudLevel: document.getElementById("hud-level"),
            hudScore: document.getElementById("hud-score"),
            hudProgress: document.getElementById("hud-progress"),
            hudTimer: document.getElementById("hud-timer"),
            hudHealth: document.getElementById("hud-health"),
            hudLives: document.getElementById("hud-lives"),
            menuScreen: document.getElementById("menu-screen"),
            levelScreen: document.getElementById("level-screen"),
            howtoScreen: document.getElementById("howto-screen"),
            settingsScreen: document.getElementById("settings-screen"),
            aboutScreen: document.getElementById("about-screen"),
            pauseScreen: document.getElementById("pause-screen"),
            gameoverScreen: document.getElementById("gameover-screen"),
            gameoverStats: document.getElementById("gameover-stats"),
            victoryScreen: document.getElementById("victory-screen"),
            victoryStats: document.getElementById("victory-stats")
        };

        this.leaves = [];
        this.motes = [];
        this.bgTrees = [];
        this.sideTrees = [];
        this.branches = [];
        this.squirrels = [];
        this.vines = [];
        this.fallingHazards = [];
        this.birds = [];
        this.snakes = [];
        this.healthPickups = [];
        this.hazardSpawnTimer = 2.2;
        this.birdSpawnTimer = 2.8;
        this.windStrength = 0;
        this.windTarget = 0;
        this.windTimer = 4.0;
        this.fallingHazards = [];
        this.hazardSpawnTimer = 2.2;
        this.finishPoint = this.currentLevel === 4
            ? { x: trunk.cx, y: groundY - 55 - 1500 * 4, radius: 38 }
            : null;

        this.pressedKeys = new Set();
        this.jumpPressed = false;

        this.player = new Player(this);
        this.sfx = new SoundFX();

        this.handleResize = this.handleResize.bind(this);
        this.handleKeyDown = this.handleKeyDown.bind(this);
        this.handleKeyUp = this.handleKeyUp.bind(this);
        this.handleBlur = this.handleBlur.bind(this);
        this.gameLoop = this.gameLoop.bind(this);
    }

    init() {
        this.handleResize();
        this.initEnvironment();
        this.player.placeOnStartBranch(this.branches);
        this.bindUI();
        this.setGameState("MENU");

        window.addEventListener("resize", this.handleResize);
        window.addEventListener("keydown", this.handleKeyDown);
        window.addEventListener("keyup", this.handleKeyUp);
        window.addEventListener("blur", this.handleBlur);

        this.isRunning = true;
        this.lastTime = performance.now();
        requestAnimationFrame(this.gameLoop);
    }

    bindUI() {
        document.getElementById("btn-play")?.addEventListener("click", () => {
            this.sfx.playClick();
            this.setGameState("LEVEL_SELECT");
        });
        document.getElementById("btn-howto")?.addEventListener("click", () => {
            this.sfx.playClick();
            this.tutorialStep = 0;
            this.updateTutorialUI();
            this.setGameState("HOWTO");
        });
        document.getElementById("btn-levels")?.addEventListener("click", () => {
            this.sfx.playClick();
            this.setGameState("LEVEL_SELECT");
        });
        document.getElementById("btn-settings")?.addEventListener("click", () => {
            this.sfx.playClick();
            this.setGameState("SETTINGS");
        });
        document.getElementById("btn-about")?.addEventListener("click", () => {
            this.sfx.playClick();
            this.setGameState("ABOUT");
        });
        document.getElementById("btn-level-back")?.addEventListener("click", () => {
            this.sfx.playClick();
            this.setGameState("MENU");
        });
        document.getElementById("btn-tut-skip")?.addEventListener("click", () => {
            this.sfx.playClick();
            this.setGameState("MENU");
        });
        document.getElementById("btn-tut-prev")?.addEventListener("click", () => {
            this.sfx.playClick();
            if (this.tutorialStep > 0) {
                this.tutorialStep -= 1;
                this.updateTutorialUI();
            }
        });
        document.getElementById("btn-tut-next")?.addEventListener("click", () => {
            this.sfx.playClick();
            if (this.tutorialStep < this.tutorialSteps.length - 1) {
                this.tutorialStep += 1;
                this.updateTutorialUI();
            }
        });
        document.getElementById("btn-tut-practice")?.addEventListener("click", () => {
            this.sfx.playClick();
            this.startGame(0);
        });
        document.getElementById("btn-settings-back")?.addEventListener("click", () => {
            this.sfx.playClick();
            this.setGameState("MENU");
        });
        document.getElementById("btn-about-back")?.addEventListener("click", () => {
            this.sfx.playClick();
            this.setGameState("MENU");
        });

        document.getElementById("opt-music")?.addEventListener("change", (e) => {
            this.sfx.musicEnabled = e.target.checked;
            if (!this.sfx.musicEnabled) this.sfx.stopMusic();
        });
        document.getElementById("opt-sfx")?.addEventListener("change", (e) => {
            this.sfx.sfxEnabled = e.target.checked;
        });

        document.querySelectorAll(".level-btn").forEach((btn) => {
            btn.addEventListener("click", () => {
                const level = Number(btn.dataset.level) || 1;
                this.startGame(level);
            });
        });

        document.getElementById("btn-pause")?.addEventListener("click", () => this.togglePause());
        document.getElementById("btn-resume")?.addEventListener("click", () => this.togglePause());
        document.getElementById("btn-restart-pause")?.addEventListener("click", () => this.startGame(this.currentLevel));
        document.getElementById("btn-menu-pause")?.addEventListener("click", () => this.setGameState("MENU"));

        document.getElementById("btn-restart-gameover")?.addEventListener("click", () => this.startGame(this.currentLevel));
        document.getElementById("btn-menu-gameover")?.addEventListener("click", () => this.setGameState("MENU"));

        document.getElementById("btn-victory-next")?.addEventListener("click", () => {
            const nextLevel = this.currentLevel === 0 ? 1 : (this.currentLevel < 4 ? this.currentLevel + 1 : 1);
            this.startGame(nextLevel);
        });
        document.getElementById("btn-victory-retry")?.addEventListener("click", () => {
            this.startGame(this.currentLevel);
        });
        document.getElementById("btn-menu-victory")?.addEventListener("click", () => this.setGameState("MENU"));
        this.updateLevelButtons();
    }

    loadUnlockedLevel() {
        try {
            const saved = Number(localStorage.getItem("treeClimber_unlockedLevel"));
            return saved >= 1 && saved <= 4 ? saved : 1;
        } catch {
            return 1;
        }
    }

    unlockNextLevel() {
        if (this.currentLevel >= this.unlockedLevel && this.currentLevel < 4) {
            this.unlockedLevel = this.currentLevel + 1;
            try {
                localStorage.setItem("treeClimber_unlockedLevel", String(this.unlockedLevel));
            } catch {
                // Ignore storage errors
            }
            this.updateLevelButtons();
        }
    }

    updateLevelButtons() {
        document.querySelectorAll(".level-btn").forEach((btn) => {
            const level = Number(btn.dataset.level) || 1;
            const locked = level > this.unlockedLevel;
            btn.disabled = locked;
            btn.style.opacity = locked ? "0.45" : "1";
            btn.style.cursor = locked ? "not-allowed" : "pointer";
        });
    }

    updateTutorialUI() {
        const step = this.tutorialSteps[this.tutorialStep];
        if (!step) return;

        const label = document.getElementById("tut-step-label");
        const title = document.getElementById("tut-title");
        const keys = document.getElementById("tut-keys");
        const desc = document.getElementById("tut-desc");
        const prevBtn = document.getElementById("btn-tut-prev");
        const nextBtn = document.getElementById("btn-tut-next");
        const practiceBtn = document.getElementById("btn-tut-practice");

        if (label) label.textContent = `Step ${this.tutorialStep + 1} of ${this.tutorialSteps.length}`;
        if (title) title.textContent = step.title;
        if (desc) desc.textContent = step.desc;
        if (keys) {
            keys.innerHTML = step.keys.map((k) => `<span class="keycap">${k}</span>`).join("");
        }

        document.querySelectorAll(".tut-dot").forEach((dot, idx) => {
            dot.classList.toggle("active", idx === this.tutorialStep);
        });

        if (prevBtn) prevBtn.style.visibility = this.tutorialStep === 0 ? "hidden" : "visible";
        const isLast = this.tutorialStep === this.tutorialSteps.length - 1;
        nextBtn?.classList.toggle("hidden", isLast);
        practiceBtn?.classList.toggle("hidden", !isLast);
    }

    renderTutorialDemo() {
        const ctx = this.tutorialCtx;
        if (!ctx) return;
        const w = this.tutorialCanvas.width;
        const h = this.tutorialCanvas.height;
        const t = this.elapsedTime;

        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = "#1b3d27";
        ctx.fillRect(0, 0, w, h);

        // Demo branch
        const shakeX = this.tutorialStep === 3 ? Math.sin(t * 45) * 3 : 0;
        ctx.fillStyle = this.tutorialStep === 3 ? "#9c6b3b" : "#5c3923";
        ctx.beginPath();
        ctx.roundRect(70 + shakeX, 112, 200, 16, 7);
        ctx.fill();

        // Demo character position based on step
        let px = w / 2;
        let py = 112;
        if (this.tutorialStep === 0) {
            px = w / 2 + Math.sin(t * 2.4) * 65;
        } else if (this.tutorialStep === 1) {
            py = 112 - Math.abs(Math.sin(t * 3)) * 48;
        } else if (this.tutorialStep === 2) {
            ctx.fillStyle = "#4a2c19";
            ctx.fillRect(w / 2 - 22, 0, 44, h);
            py = 112 - ((t * 35) % 70);
        } else if (this.tutorialStep === 3) {
            px = w / 2 + (Math.sin(t * 2.5) > 0.4 ? 55 : 0);
            py = 112 - (Math.sin(t * 2.5) > 0.4 ? 26 : 0);
        } else if (this.tutorialStep === 4) {
            const birdX = (t * 110) % (w + 40) - 20;
            ctx.fillStyle = "#37474f";
            ctx.beginPath();
            ctx.ellipse(birdX, 55, 11, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            py = 112 - Math.abs(Math.sin(t * 3.2)) * 38;
        }

        // Mini climber icon
        ctx.fillStyle = "#4f9d45";
        ctx.beginPath();
        ctx.roundRect(px - 9, py - 26, 18, 18, 4);
        ctx.fill();
        ctx.fillStyle = "#f7cba4";
        ctx.beginPath();
        ctx.arc(px, py - 32, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#d9534f";
        ctx.beginPath();
        ctx.arc(px, py - 34, 7.5, Math.PI, 0);
        ctx.fill();
    }

    setGameState(state) {
        this.gameState = state;
        const {
            hud, menuScreen, levelScreen, howtoScreen, settingsScreen, aboutScreen,
            pauseScreen, gameoverScreen, victoryScreen
        } = this.ui;

        hud?.classList.toggle("hidden", state !== "PLAYING" && state !== "PAUSED");
        menuScreen?.classList.toggle("hidden", state !== "MENU");
        levelScreen?.classList.toggle("hidden", state !== "LEVEL_SELECT");
        howtoScreen?.classList.toggle("hidden", state !== "HOWTO");
        settingsScreen?.classList.toggle("hidden", state !== "SETTINGS");
        aboutScreen?.classList.toggle("hidden", state !== "ABOUT");
        pauseScreen?.classList.toggle("hidden", state !== "PAUSED");
        gameoverScreen?.classList.toggle("hidden", state !== "GAMEOVER");
        victoryScreen?.classList.toggle("hidden", state !== "VICTORY");

        if (state === "PLAYING") {
            this.sfx.startMusic();
        } else {
            this.sfx.stopMusic();
        }
    }

    startGame(level = 1) {
        this.currentLevel = level;
        this.score = 0;
        this.bonusScore = 0;
        this.health = 100;
        this.lives = 3;
        this.obstaclesAvoided = 0;
        this.lastCheckpoint = null;
        this.playTime = 0;
        this.countdownTime = level === 1 ? 0 : 90 + (level - 2) * 30;
        this.maxHeightClimbed = 0;
        this.cameraY = 0;

        this.buildBranches();
        this.player.placeOnStartBranch(this.branches);
        this.startY = this.player.y;
        this.updateHUD();
        this.setGameState("PLAYING");
    }

    saveLevelScore(level, score) {
        try {
            const key = "treeClimber_bestScores";
            const raw = localStorage.getItem(key);
            const scores = raw ? JSON.parse(raw) : {};
            if (!scores[level] || score > scores[level]) {
                scores[level] = score;
                localStorage.setItem(key, JSON.stringify(scores));
            }
        } catch {
            // Ignore storage errors in restricted environments
        }
    }

    saveFinalStats() {
        try {
            localStorage.setItem("treeClimber_finalStats", JSON.stringify({
                totalScore: this.score,
                totalTime: Math.round(this.playTime),
                completedLevels: 4,
                rewards: ["Summit Crown", "Forest Explorer"],
                completedAt: new Date().toISOString()
            }));
        } catch {
            // Ignore storage errors
        }
    }

    togglePause() {
        if (this.gameState === "PLAYING") {
            this.setGameState("PAUSED");
        } else if (this.gameState === "PAUSED") {
            this.setGameState("PLAYING");
        }
    }

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }

    getClimbingProgress() {
        if (this.currentLevel === 1 && this.finishPoint) {
            const total = Math.max(1, this.startY - this.finishPoint.y);
            const current = Math.max(0, this.startY - this.player.y);
            return Math.min(100, Math.round((current / total) * 100));
        }
        const target = this.levelTargets[this.currentLevel] || 400;
        return Math.min(100, Math.round((this.maxHeightClimbed / target) * 100));
    }

    updateHUD() {
        if (this.ui.hudLevel) {
            this.ui.hudLevel.textContent = this.currentLevel === 0 ? "Practice" : String(this.currentLevel);
        }
        if (this.ui.hudScore) this.ui.hudScore.textContent = String(this.score);
        if (this.ui.hudProgress) this.ui.hudProgress.textContent = `${this.getClimbingProgress()}%`;
        if (this.ui.hudTimer) {
            this.ui.hudTimer.textContent = this.currentLevel <= 1
                ? `${this.formatTime(this.playTime)} (Relaxed)`
                : this.formatTime(Math.max(0, this.countdownTime));
        }
        if (this.ui.hudHealth) {
            this.ui.hudHealth.textContent = `${Math.max(0, this.health)}%`;
        }
        if (this.ui.hudLives) {
            this.ui.hudLives.textContent = this.lives > 0 ? "❤️".repeat(this.lives) : "0";
        }
    }

    getGroundY() {
        return this.height - Math.max(64, Math.floor(this.height * 0.11));
    }

    getTrunkBounds() {
        const trunkWidth = Math.min(180, Math.max(115, this.width * 0.16));
        const cx = this.width / 2;
        return {
            cx,
            width: trunkWidth,
            left: cx - trunkWidth / 2,
            right: cx + trunkWidth / 2
        };
    }

    handleBlur() {
        this.pressedKeys.clear();
        this.jumpPressed = false;
    }

    getInputState() {
        return {
            left: this.pressedKeys.has("ArrowLeft") || this.pressedKeys.has("KeyA"),
            right: this.pressedKeys.has("ArrowRight") || this.pressedKeys.has("KeyD"),
            up: this.pressedKeys.has("ArrowUp") || this.pressedKeys.has("KeyW"),
            down: this.pressedKeys.has("ArrowDown") || this.pressedKeys.has("KeyS"),
            jumpPressed: this.jumpPressed
        };
    }

    handleKeyDown(e) {
        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(e.code)) {
            if (this.gameState === "PLAYING") {
                e.preventDefault();
            }
        }
        if ((e.code === "Escape" || e.code === "KeyP") && !e.repeat) {
            this.togglePause();
            return;
        }
        this.pressedKeys.add(e.code);
        if (e.code === "Space" && !e.repeat) {
            this.jumpPressed = true;
        }
    }

    handleKeyUp(e) {
        this.pressedKeys.delete(e.code);
    }

    handleResize() {
        const container = this.canvas.parentElement;
        const rect = container
            ? container.getBoundingClientRect()
            : { width: window.innerWidth, height: window.innerHeight };

        this.dpr = window.devicePixelRatio || 1;
        this.width = Math.max(1, Math.floor(rect.width));
        this.height = Math.max(1, Math.floor(rect.height));

        this.canvas.width = Math.floor(this.width * this.dpr);
        this.canvas.height = Math.floor(this.height * this.dpr);
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

        this.buildStaticTrees();
        this.buildBranches();
    }

    initEnvironment() {
        const leafColors = ["#5ca342", "#7cc453", "#428533", "#a3c948", "#d4b44a"];
        this.leaves = Array.from({ length: 32 }, () => ({
            x: Math.random() * this.width,
            y: Math.random() * this.height,
            size: 5 + Math.random() * 6,
            speedY: 22 + Math.random() * 28,
            swayAmp: 18 + Math.random() * 26,
            swayFreq: 0.8 + Math.random() * 1.4,
            phase: Math.random() * Math.PI * 2,
            rotation: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 2.2,
            color: leafColors[Math.floor(Math.random() * leafColors.length)],
            alpha: 0.7 + Math.random() * 0.3
        }));

        this.motes = Array.from({ length: 28 }, () => ({
            x: Math.random() * this.width,
            y: Math.random() * this.height,
            radius: 1.2 + Math.random() * 2.4,
            speedY: -6 - Math.random() * 12,
            speedX: (Math.random() - 0.5) * 10,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.25 + Math.random() * 0.45
        }));

        this.buildStaticTrees();
        this.buildBranches();
    }

    buildStaticTrees() {
        const bgCount = 14;
        this.bgTrees = Array.from({ length: bgCount }, (_, i) => {
            const t = i / (bgCount - 1);
            return {
                x: t * this.width,
                width: 24 + ((i * 17) % 28),
                heightFactor: 0.52 + ((i * 13) % 25) / 100,
                layer: i % 2
            };
        });

        this.sideTrees = [
            { xRatio: 0.06, width: 54, canopyRadius: 95, tint: "#1d4428" },
            { xRatio: 0.17, width: 42, canopyRadius: 78, tint: "#235230" },
            { xRatio: 0.83, width: 44, canopyRadius: 82, tint: "#235230" },
            { xRatio: 0.94, width: 58, canopyRadius: 98, tint: "#1d4428" }
        ];
    }

    buildBranches() {
        const groundY = this.getGroundY();
        const trunk = this.getTrunkBounds();
        this.squirrels = [];
        this.vines = [];
        this.fallingHazards = [];
        this.birds = [];
        this.snakes = [];
        this.healthPickups = [];
        this.hazardSpawnTimer = 2.2;
        this.birdSpawnTimer = 2.8;
        this.windStrength = 0;
        this.windTarget = 0;
        this.windTimer = 4.0;

        if (this.currentLevel === 0) {
            const topY = 120;
            const span = Math.max(220, groundY - 60 - topY);
            const step = span / 4;

            // Practice Mode: 3 stable branches + 2 unstable branches + safe ground
            this.branches = [
                this.createBranch(trunk.cx - 115, groundY - 55, 230, "center", "stable"),
                this.createBranch(trunk.left - 175, groundY - 55 - step, 190, "left", "unstable"),
                this.createBranch(trunk.right - 15, groundY - 55 - step * 2, 190, "right", "stable"),
                this.createBranch(trunk.left - 175, groundY - 55 - step * 3, 190, "left", "unstable"),
                this.createBranch(trunk.cx - 95, topY, 190, "center", "stable")
            ];

            this.finishPoint = { x: trunk.cx, y: topY, radius: 34 };
            return;
        }

        if (this.currentLevel === 1) {
            const topY = 105;
            const span = Math.max(240, groundY - 60 - topY);
            const step = span / 5;

            // Single-screen beginner-friendly layout: wide, stable branches + 1 unstable training branch
            this.branches = [
                // Starting platform at the bottom
                this.createBranch(trunk.cx - 110, groundY - 55, 220, "center", "stable"),
                this.createBranch(trunk.left - 175, groundY - 55 - step, 190, "left", "stable"),
                this.createBranch(trunk.right - 15, groundY - 55 - step * 2, 190, "right", "unstable"),
                this.createBranch(trunk.left - 170, groundY - 55 - step * 3, 185, "left", "stable", true),
                this.createBranch(trunk.right - 15, groundY - 55 - step * 4, 185, "right", "stable"),
                // Finish platform near the top
                this.createBranch(trunk.cx - 95, topY, 190, "center", "stable")
            ];

            this.finishPoint = {
                x: trunk.cx,
                y: topY,
                radius: 34
            };
            return;
        }

        this.finishPoint = this.currentLevel === 4
            ? { x: trunk.cx, y: groundY - 55 - 1500 * 4, radius: 38 }
            : null;
        this.branches = [
            this.createBranch(trunk.left - 135, groundY - 115, 150, "left", "stable"),
            this.createBranch(trunk.right - 15, groundY - 225, 150, "right", "unstable"),
            this.createBranch(trunk.left - 125, groundY - 335, 140, "left", "stable"),
            this.createBranch(trunk.right - 15, groundY - 445, 140, "right", "unstable")
        ];
        this.ensureBranches();
    }

    createBranch(x, y, width, side, type = "stable", hasCheckpoint = false, motionType = "none", disappearing = false, collapseDelay = 1.25) {
        return {
            x,
            baseX: x,
            y,
            baseY: y,
            width,
            side,
            type,
            hasCheckpoint,
            checkpointClaimed: false,
            motionType, // none | horizontal | vertical | swing
            moveRange: motionType === "none" ? 0 : (motionType === "vertical" ? 28 : 38),
            moveSpeed: motionType === "none" ? 0 : 1.7 + Math.random() * 0.7,
            movePhase: Math.random() * Math.PI * 2,
            prevX: x,
            prevY: y,
            disappearing,
            disappearTimer: Math.random() * 4,
            isHidden: false,
            collapseDelay,
            state: "intact", // intact | shaking | collapsed
            shakeTimer: 0,
            collapseY: 0,
            collapseAlpha: 1
        };
    }

    ensureBranches() {
        const trunk = this.getTrunkBounds();
        let highestY = this.branches.length > 0
            ? Math.min(...this.branches.map((b) => b.y))
            : this.getGroundY();

        while (highestY > this.cameraY - 250) {
            const isLevel2 = this.currentLevel === 2;
            const isLevel3 = this.currentLevel === 3;
            const isLevel4 = this.currentLevel === 4;
            const nextSide = this.branches.length % 2 === 0 ? "left" : "right";
            const gap = isLevel4
                ? 125 + Math.random() * 25
                : (isLevel3 ? 122 + Math.random() * 24 : (isLevel2 ? 118 + Math.random() * 24 : 100 + Math.random() * 28));
            const width = isLevel4
                ? 70 + Math.random() * 25
                : (isLevel3 ? 75 + Math.random() * 27 : (isLevel2 ? 95 + Math.random() * 30 : 125 + Math.random() * 35));
            const y = highestY - gap;
            const offset = (isLevel3 || isLevel4) ? 8 + Math.random() * 24 : (isLevel2 ? 10 + Math.random() * 22 : 15);
            const x = nextSide === "left"
                ? trunk.left - width + offset
                : trunk.right - offset;
            const unstableChance = isLevel4 ? 0.7 : (isLevel3 ? 0.65 : (isLevel2 ? 0.55 : 0.38));
            const type = Math.random() < unstableChance ? "unstable" : "stable";
            const hasCheckpoint = this.branches.length % 6 === 0;

            let motionType = "none";
            if (this.currentLevel >= 2) {
                const mod = this.branches.length % 7;
                if (mod === 2) motionType = "horizontal";
                else if (mod === 4) motionType = "vertical";
                else if (mod === 5) motionType = "swing";
            }
            const disappearing = this.currentLevel >= 2 && type === "stable" && motionType === "none" && this.branches.length % 6 === 3;
            const collapseDelay = isLevel4
                ? 0.65 + Math.random() * 0.35
                : (isLevel2 ? 0.85 + Math.random() * 0.6 : 1.25);

            const branch = this.createBranch(x, y, width, nextSide, type, hasCheckpoint, motionType, disappearing, collapseDelay);
            this.branches.push(branch);

            // Spawn a squirrel on select stable, non-moving, non-disappearing branches in Level 2+
            if (this.currentLevel >= 2 && motionType === "none" && !disappearing && type === "stable" && this.branches.length % 3 === 0) {
                const aggressive = this.currentLevel === 3;
                this.squirrels.push({
                    branch,
                    x: branch.x + branch.width * 0.5,
                    y: branch.y,
                    dir: Math.random() < 0.5 ? 1 : -1,
                    speed: aggressive ? 105 + Math.random() * 30 : 65 + Math.random() * 35,
                    aggressive
                });
            }

            // Spawn a snake resting on select branches in Level 3
            if (this.currentLevel === 3 && motionType === "none" && !disappearing && type === "stable" && this.branches.length % 4 === 1) {
                this.snakes.push({
                    branch,
                    x: branch.x + branch.width * 0.5,
                    y: branch.y,
                    phase: Math.random() * Math.PI * 2
                });
            }

            // Spawn a health recovery collectible on select branches
            if (this.currentLevel >= 2 && type === "stable" && this.branches.length % 8 === 0) {
                this.healthPickups.push({
                    x: branch.x + branch.width * 0.5,
                    y: branch.y - 22,
                    collected: false
                });
            }

            // Spawn a swinging vine near select branches in Level 2+
            if (this.currentLevel >= 2 && this.branches.length % 5 === 0) {
                this.vines.push({
                    anchorX: nextSide === "left" ? trunk.left - 55 : trunk.right + 55,
                    anchorY: y - 95,
                    length: 82,
                    maxAngle: 0.65,
                    speed: 2.2 + Math.random() * 0.6,
                    phase: Math.random() * Math.PI * 2,
                    tipX: 0,
                    tipY: 0
                });
            }

            highestY = y;
        }
    }

    update(deltaTime) {
        const dt = Math.min(deltaTime, 0.05);
        if (this.gameState === "PAUSED") return;

        this.elapsedTime += dt;

        if (this.gameState === "PLAYING") {
            this.playTime += dt;

            // Update wind gusts in Level 2 & 3 (gentle in L2, stronger in L3)
            if (this.currentLevel >= 2) {
                this.windTimer -= dt;
                if (this.windTimer <= 0) {
                    this.windTimer = 4.5 + Math.random() * 3.5;
                    const dir = Math.random() < 0.5 ? -1 : 1;
                    const maxForce = this.currentLevel === 4 ? 1.15 : (this.currentLevel === 3 ? 1.0 : 0.55);
                    this.windTarget = Math.random() < 0.3 ? 0 : dir * maxForce;
                }
                this.windStrength += (this.windTarget - this.windStrength) * Math.min(1, dt * 1.8);

                // Apply wind drift to airborne player without making ground controls unpredictable
                if (!this.player.onGround && !this.player.isClimbing) {
                    this.player.x += this.windStrength * 65 * dt;
                }
            } else if (this.currentLevel === 4) {
            skyGrad.addColorStop(0, "#13294b");
            skyGrad.addColorStop(0.42, "#2c5282");
            skyGrad.addColorStop(0.78, "#d97757");
            skyGrad.addColorStop(1, "#f6ad55");
        } else {
                this.windStrength = 0;
            }
            if (this.currentLevel > 1) {
                this.countdownTime -= dt;
                if (this.countdownTime <= 0) {
                    this.countdownTime = 0;
                    this.failedAttempts += 1;
                    this.updateHUD();
                    if (this.ui.gameoverStats) {
                        this.ui.gameoverStats.textContent = `Time's Up! Score: ${this.score} · Attempts: ${this.failedAttempts}`;
                    }
                    this.setGameState("GAMEOVER");
                    return;
                }
            }

            this.player.update(
                dt,
                this.getInputState(),
                this.branches,
                this.getTrunkBounds(),
                this.getGroundY()
            );
            this.jumpPressed = false;

            // Checkpoints on branches
            for (const branch of this.branches) {
                if (branch.hasCheckpoint && !branch.checkpointClaimed) {
                    const onThisBranch =
                        this.player.onGround &&
                        Math.abs(this.player.y - branch.y) < 4 &&
                        this.player.x >= branch.x &&
                        this.player.x <= branch.x + branch.width;
                    if (onThisBranch) {
                        branch.checkpointClaimed = true;
                        this.bonusScore += 150;
                        this.lastCheckpoint = { x: branch.x + branch.width * 0.5, y: branch.y };
                    }
                }
            }

            // Update moving, disappearing & unstable branches
            for (const branch of this.branches) {
                if (branch.state !== "collapsed") {
                    if (branch.motionType !== "none") {
                        branch.prevX = branch.x;
                        branch.prevY = branch.y;
                        const wave = Math.sin(this.elapsedTime * branch.moveSpeed + branch.movePhase);

                        if (branch.motionType === "horizontal") {
                            branch.x = branch.baseX + wave * branch.moveRange;
                        } else if (branch.motionType === "vertical") {
                            branch.y = branch.baseY + wave * branch.moveRange;
                        } else if (branch.motionType === "swing") {
                            branch.x = branch.baseX + wave * branch.moveRange;
                            branch.y = branch.baseY + (1 - Math.cos(wave * 0.9)) * 18;
                        }

                        const dx = branch.x - branch.prevX;
                        const dy = branch.y - branch.prevY;
                        if (
                            !branch.isHidden &&
                            this.player.onGround &&
                            Math.abs(this.player.y - branch.prevY) < 6 &&
                            this.player.x >= branch.x - 12 &&
                            this.player.x <= branch.x + branch.width + 12
                        ) {
                            this.player.x += dx;
                            this.player.y += dy;
                        }
                    }

                    if (branch.disappearing) {
                        branch.disappearTimer = (branch.disappearTimer + dt) % 4.5;
                        branch.isHidden = branch.disappearTimer > 3.0;
                    }
                }

                if (branch.type !== "unstable") continue;
                if (branch.state === "shaking") {
                    branch.shakeTimer += dt;
                    if (branch.shakeTimer >= branch.collapseDelay) {
                        branch.state = "collapsed";
                        this.sfx.playCollapse();
                    }
                } else if (branch.state === "collapsed" && branch.collapseAlpha > 0) {
                    branch.collapseY += 260 * dt;
                    branch.collapseAlpha = Math.max(0, branch.collapseAlpha - 2.2 * dt);
                }
            }

            // Update squirrels & check player collision
            for (const sq of this.squirrels) {
                if (sq.branch.state === "collapsed") continue;
                sq.x += sq.dir * sq.speed * dt;
                const minX = sq.branch.x + 16;
                const maxX = sq.branch.x + sq.branch.width - 16;
                if (sq.x <= minX) {
                    sq.x = minX;
                    sq.dir = 1;
                } else if (sq.x >= maxX) {
                    sq.x = maxX;
                    sq.dir = -1;
                }

                if (this.player.knockbackTimer <= 0) {
                    const dx = this.player.x - sq.x;
                    const dy = (this.player.y - 22) - (sq.y - 10);
                    if (Math.hypot(dx, dy) < 26) {
                        if (sq.aggressive) {
                            this.damagePlayer(dx >= 0 ? 1 : -1);
                        } else if (this.currentLevel === 4) {
            skyGrad.addColorStop(0, "#13294b");
            skyGrad.addColorStop(0.42, "#2c5282");
            skyGrad.addColorStop(0.78, "#d97757");
            skyGrad.addColorStop(1, "#f6ad55");
        } else {
                            this.applyPlayerKnockback(dx >= 0 ? 1 : -1);
                        }
                    }
                }
            }

            // Update swinging vines & check player collision
            for (const vine of this.vines) {
                const angle = Math.sin(this.elapsedTime * vine.speed + vine.phase) * vine.maxAngle;
                vine.tipX = vine.anchorX + Math.sin(angle) * vine.length;
                vine.tipY = vine.anchorY + Math.cos(angle) * vine.length;

                if (this.player.knockbackTimer <= 0) {
                    const dx = this.player.x - vine.tipX;
                    const dy = (this.player.y - 26) - vine.tipY;
                    if (Math.hypot(dx, dy) < 28) {
                        this.applyPlayerKnockback(dx >= 0 ? 1 : -1);
                    }
                }
            }

            // Update falling hazards (coconuts & wooden debris) in Level 2+
            if (this.currentLevel >= 2) {
                this.hazardSpawnTimer -= dt;
                if (this.hazardSpawnTimer <= 0) {
                    this.hazardSpawnTimer = this.currentLevel === 4
                        ? 1.4 + Math.random() * 1.2
                        : 1.8 + Math.random() * 1.8;
                    const margin = 60;
                    const x = margin + Math.random() * Math.max(40, this.width - margin * 2);
                    this.fallingHazards.push({
                        x,
                        y: this.cameraY + 26,
                        vy: 0,
                        rot: 0,
                        rotSpeed: (Math.random() - 0.5) * 6,
                        kind: Math.random() < 0.55 ? "coconut" : "debris",
                        state: "warning", // warning | falling
                        warningTimer: 0.85
                    });
                }

                for (let i = this.fallingHazards.length - 1; i >= 0; i--) {
                    const h = this.fallingHazards[i];
                    if (h.state === "warning") {
                        h.y = this.cameraY + 26;
                        h.warningTimer -= dt;
                        if (h.warningTimer <= 0) {
                            h.state = "falling";
                            h.vy = 120;
                        }
                    } else if (this.currentLevel === 4) {
            skyGrad.addColorStop(0, "#13294b");
            skyGrad.addColorStop(0.42, "#2c5282");
            skyGrad.addColorStop(0.78, "#d97757");
            skyGrad.addColorStop(1, "#f6ad55");
        } else {
                        h.vy = Math.min(380, h.vy + 480 * dt);
                        h.y += h.vy * dt;
                        h.rot += h.rotSpeed * dt;

                        if (this.player.knockbackTimer <= 0) {
                            const dx = this.player.x - h.x;
                            const dy = (this.player.y - 26) - h.y;
                            if (Math.hypot(dx, dy) < 25) {
                                this.applyPlayerKnockback(dx >= 0 ? 1 : -1);
                                this.fallingHazards.splice(i, 1);
                                continue;
                            }
                        }

                        if (h.y > this.cameraY + this.height + 60) {
                            this.obstaclesAvoided += 1;
                            this.fallingHazards.splice(i, 1);
                        }
                    }
                }
            }

            // Update Level 3 & 4 wildlife hazards (flying birds & resting snakes)
            if (this.currentLevel >= 3) {
                this.birdSpawnTimer -= dt;
                if (this.birdSpawnTimer <= 0) {
                    this.birdSpawnTimer = this.currentLevel === 4
                        ? 2.0 + Math.random() * 1.4
                        : 2.6 + Math.random() * 1.8;
                    const fromLeft = Math.random() < 0.5;
                    this.birds.push({
                        x: fromLeft ? 24 : this.width - 24,
                        y: this.cameraY + 90 + Math.random() * (this.height - 200),
                        dir: fromLeft ? 1 : -1,
                        speed: 210 + Math.random() * 70,
                        state: "warning", // warning | flying
                        warningTimer: 0.75
                    });
                }

                for (let i = this.birds.length - 1; i >= 0; i--) {
                    const b = this.birds[i];
                    if (b.state === "warning") {
                        b.warningTimer -= dt;
                        if (b.warningTimer <= 0) {
                            b.state = "flying";
                            b.x = b.dir === 1 ? -20 : this.width + 20;
                        }
                    } else if (this.currentLevel === 4) {
            skyGrad.addColorStop(0, "#13294b");
            skyGrad.addColorStop(0.42, "#2c5282");
            skyGrad.addColorStop(0.78, "#d97757");
            skyGrad.addColorStop(1, "#f6ad55");
        } else {
                        b.x += b.dir * b.speed * dt;
                        if (this.player.knockbackTimer <= 0) {
                            const dx = this.player.x - b.x;
                            const dy = (this.player.y - 26) - b.y;
                            if (Math.hypot(dx, dy) < 26) {
                                this.damagePlayer(b.dir);
                            }
                        }
                        if (b.x < -50 || b.x > this.width + 50) {
                            this.obstaclesAvoided += 1;
                            this.birds.splice(i, 1);
                        }
                    }
                }

                for (const snake of this.snakes) {
                    if (snake.branch.state === "collapsed") continue;
                    if (this.player.knockbackTimer <= 0) {
                        const dx = this.player.x - snake.x;
                        const dy = (this.player.y - 16) - (snake.y - 8);
                        if (Math.hypot(dx, dy) < 24) {
                            this.damagePlayer(dx >= 0 ? 1 : -1);
                        }
                    }
                }
            }

            // Collect health recovery pickups
            for (const pickup of this.healthPickups) {
                if (pickup.collected) continue;
                const dx = this.player.x - pickup.x;
                const dy = (this.player.y - 26) - pickup.y;
                if (Math.hypot(dx, dy) < 26) {
                    pickup.collected = true;
                    this.health = Math.min(this.maxHealth, this.health + 35);
                    this.sfx.playJump();
                    this.updateHUD();
                }
            }

            // Track climbing height & level-specific score
            const climbed = Math.max(0, Math.floor((this.startY - this.player.y) / 4));
            if (climbed > this.maxHeightClimbed) {
                this.maxHeightClimbed = climbed;
            }
            const pointsPerMeter = this.currentLevel === 1 ? 10 : (this.currentLevel === 2 ? 15 : 20);
            this.score = this.maxHeightClimbed * pointsPerMeter + this.bonusScore;

            if (this.currentLevel === 0) {
            const topY = 120;
            const span = Math.max(220, groundY - 60 - topY);
            const step = span / 4;

            // Practice Mode: 3 stable branches + 2 unstable branches + safe ground
            this.branches = [
                this.createBranch(trunk.cx - 115, groundY - 55, 230, "center", "stable"),
                this.createBranch(trunk.left - 175, groundY - 55 - step, 190, "left", "unstable"),
                this.createBranch(trunk.right - 15, groundY - 55 - step * 2, 190, "right", "stable"),
                this.createBranch(trunk.left - 175, groundY - 55 - step * 3, 190, "left", "unstable"),
                this.createBranch(trunk.cx - 95, topY, 190, "center", "stable")
            ];

            this.finishPoint = { x: trunk.cx, y: topY, radius: 34 };
            return;
        }

        if (this.currentLevel === 1) {
                this.cameraY = 0;
            } else if (this.currentLevel === 4) {
            skyGrad.addColorStop(0, "#13294b");
            skyGrad.addColorStop(0.42, "#2c5282");
            skyGrad.addColorStop(0.78, "#d97757");
            skyGrad.addColorStop(1, "#f6ad55");
        } else {
                // Smooth camera follow for upward climbing progression
                const targetCameraY = Math.min(0, this.player.y - this.height * 0.48);
                this.cameraY += (targetCameraY - this.cameraY) * Math.min(1, dt * 6);
                this.ensureBranches();
            }

            // Fall below visible camera view -> lose a life or Game Over
            if (this.cameraY < -50 && this.player.y > this.cameraY + this.height + 60) {
                this.lives -= 1;
                this.failedAttempts += 1;
                if (this.lives <= 0) {
                    this.updateHUD();
                    if (this.ui.gameoverStats) {
                        this.ui.gameoverStats.textContent = `Score: ${this.score} · Height: ${this.maxHeightClimbed}m · Failed Attempts: ${this.failedAttempts}`;
                    }
                    this.setGameState("GAMEOVER");
                    return;
                }
                // Respawn on a safe branch near the camera
                const safeBranch = this.branches.find(
                    (b) => b.y >= this.cameraY + 120 && b.y <= this.cameraY + this.height - 100
                ) || this.branches[0];
                if (safeBranch) {
                    this.player.x = safeBranch.x + safeBranch.width * 0.5;
                    this.player.y = safeBranch.y;
                    this.player.vx = 0;
                    this.player.vy = 0;
                    this.player.isClimbing = false;
                }
            }

            // Check level victory target
            if (this.currentLevel <= 1 && this.finishPoint) {
                const dx = this.player.x - this.finishPoint.x;
                const dy = (this.player.y - this.player.height * 0.5) - (this.finishPoint.y - 18);
                if (Math.hypot(dx, dy) <= this.finishPoint.radius + 16) {
                    if (this.currentLevel === 0) {
                        const titleEl = this.ui.victoryScreen?.querySelector(".screen-title");
                        const nextBtn = document.getElementById("btn-victory-next");
                        if (titleEl) titleEl.textContent = "Training Complete!";
                        if (nextBtn) nextBtn.textContent = "Start Level 1";
                        if (this.ui.victoryStats) {
                            this.ui.victoryStats.textContent =
                                `Great job! You mastered movement, jumping, and unstable branches.`;
                        }
                        this.setGameState("VICTORY");
                        return;
                    }
                    const completionBonus = 500;
                    this.bonusScore += completionBonus;
                    this.score += completionBonus;
                    this.saveLevelScore(this.currentLevel, this.score);
                    this.unlockNextLevel();
                    this.updateHUD();
                    if (this.ui.victoryStats) {
                        this.ui.victoryStats.textContent = `Score: ${this.score} (+${completionBonus} Bonus) · Time: ${this.formatTime(this.playTime)}`;
                    }
                    this.setGameState("VICTORY");
                    return;
                }
            } else if (this.currentLevel === 4) {
            skyGrad.addColorStop(0, "#13294b");
            skyGrad.addColorStop(0.42, "#2c5282");
            skyGrad.addColorStop(0.78, "#d97757");
            skyGrad.addColorStop(1, "#f6ad55");
        } else {
                const target = this.levelTargets[this.currentLevel] || 400;
                if (this.maxHeightClimbed >= target) {
                    const completionBonus = this.currentLevel === 2 ? 750 : 1200;
                    const timeBonus = Math.max(0, Math.floor(this.countdownTime)) * 15;
                    const survivalBonus = this.lives * 200 + this.health * 5;
                    this.bonusScore += completionBonus + timeBonus + survivalBonus;
                    this.score += completionBonus + timeBonus + survivalBonus;
                    this.saveLevelScore(this.currentLevel, this.score);
                    this.unlockNextLevel();
                    this.updateHUD();
                    if (this.currentLevel === 4) {
                        this.saveFinalStats();
                        const titleEl = this.ui.victoryScreen?.querySelector(".screen-title");
                        if (titleEl) titleEl.textContent = "Summit Conquered!";
                        if (this.ui.victoryStats) {
                            this.ui.victoryStats.textContent =
                                `Total Score: ${this.score} · Time: ${this.formatTime(this.playTime)} · Levels: 4/4 · Rewards: 🏆 Summit Crown`;
                        }
                    } else {
                        const titleEl = this.ui.victoryScreen?.querySelector(".screen-title");
                        if (titleEl) titleEl.textContent = "Level Completed!";
                        if (this.ui.victoryStats) {
                            this.ui.victoryStats.textContent =
                                `Score: ${this.score} (+${timeBonus} Time, +${survivalBonus} Survival) · Avoided: ${this.obstaclesAvoided}`;
                        }
                    }
                    this.setGameState("VICTORY");
                    return;
                }
            }

            this.updateHUD();
        }

        for (const leaf of this.leaves) {
            leaf.y += leaf.speedY * dt;
            leaf.x += (Math.sin(this.elapsedTime * leaf.swayFreq + leaf.phase) * leaf.swayAmp + this.windStrength * 140) * dt;
            leaf.rotation += (leaf.rotSpeed + this.windStrength * 2.5) * dt;

            if (leaf.y - leaf.size > this.height) {
                leaf.y = -leaf.size * 2;
                leaf.x = Math.random() * this.width;
            }
            if (leaf.x < -30) leaf.x = this.width + 20;
            if (leaf.x > this.width + 30) leaf.x = -20;
        }

        for (const mote of this.motes) {
            mote.y += mote.speedY * dt;
            mote.x += (mote.speedX + Math.sin(this.elapsedTime + mote.phase) * 6) * dt;

            if (mote.y < -10) {
                mote.y = this.height + 10;
                mote.x = Math.random() * this.width;
            }
        }
    }

    applyPlayerKnockback(dir) {
        this.player.knockbackTimer = 0.6;
        this.player.isClimbing = false;
        this.player.onGround = false;
        this.player.vx = dir * 240;
        this.player.vy = -260;
        this.sfx.playCreak();
    }

    damagePlayer(dir) {
        this.health -= 35;
        this.applyPlayerKnockback(dir);
        this.player.knockbackTimer = 1.4;
        this.sfx.playCollapse();

        if (this.health <= 0) {
            this.lives -= 1;
            this.failedAttempts += 1;
            if (this.lives <= 0) {
                this.health = 0;
                this.updateHUD();
                if (this.ui.gameoverStats) {
                    this.ui.gameoverStats.textContent =
                        `Score: ${this.score} · Height: ${this.maxHeightClimbed}m · Failed Attempts: ${this.failedAttempts}`;
                }
                this.setGameState("GAMEOVER");
                return;
            }
            this.health = this.maxHealth;
            if (this.lastCheckpoint) {
                this.player.x = this.lastCheckpoint.x;
                this.player.y = this.lastCheckpoint.y;
                this.player.vx = 0;
                this.player.vy = 0;
            }
        }
        this.updateHUD();
    }

    render() {
        const ctx = this.ctx;
        const groundY = this.getGroundY();

        this.drawSkyAndBackground(ctx, groundY);
        this.drawDistantForest(ctx, groundY);
        this.drawSunbeams(ctx);
        this.drawSurroundingTrees(ctx, groundY);

        ctx.save();
        ctx.translate(0, -this.cameraY);
        this.drawCentralTrunk(ctx, groundY);
        this.drawBranches(ctx);
        this.drawVines(ctx);
        this.drawHealthPickups(ctx);
        this.drawSquirrels(ctx);
        this.drawSnakes(ctx);
        this.drawBirds(ctx);
        this.drawFallingHazards(ctx);
        this.drawFinishPoint(ctx);
        this.drawGroundAndFoliage(ctx, groundY);
        this.player.render(ctx);
        ctx.restore();

        this.drawMotes(ctx);
        this.drawLeaves(ctx);
        if (this.currentLevel === 3) {
            this.drawCanopyFoliage(ctx);
        }
        if (this.gameState === "PLAYING" && Math.abs(this.windStrength) > 0.12) {
            this.drawWindEffects(ctx);
        }
        if (this.gameState === "PLAYING" && this.currentLevel === 0) {
            this.drawPracticeOverlay(ctx);
        }
        if (this.gameState === "HOWTO") {
            this.renderTutorialDemo();
        }
    }

    drawPracticeOverlay(ctx) {
        ctx.save();
        const boxW = Math.min(380, this.width - 32);
        const bx = (this.width - boxW) / 2;
        const by = 68;

        ctx.fillStyle = "rgba(16, 36, 22, 0.82)";
        ctx.strokeStyle = "rgba(212, 175, 55, 0.55)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(bx, by, boxW, 56, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#fff8e1";
        ctx.font = "bold 13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("PRACTICE MODE — Safe Landing Area · No Enemies", this.width / 2, by + 20);

        ctx.fillStyle = "#aed581";
        ctx.font = "12px system-ui, sans-serif";
        ctx.fillText("Move: [A/D] or [←/→]  ·  Climb: [W/S]  ·  Jump: [SPACE]", this.width / 2, by + 40);
        ctx.restore();
    }

    drawWindEffects(ctx) {
        ctx.save();
        const dir = this.windStrength >= 0 ? 1 : -1;
        const alpha = Math.min(0.45, Math.abs(this.windStrength) * 0.45);

        // Subtle horizontal wind streaks
        ctx.strokeStyle = `rgba(220, 245, 225, ${alpha * 0.6})`;
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 6; i++) {
            const y = ((i * 137 + this.elapsedTime * 35) % this.height);
            const x = ((this.elapsedTime * 280 * dir + i * 210) % (this.width + 160) + (this.width + 160)) % (this.width + 160) - 80;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + 55 * dir, y);
            ctx.stroke();
        }

        // Wind direction indicator badge
        const bx = this.width - 130;
        const by = 74;
        ctx.fillStyle = "rgba(16, 36, 22, 0.78)";
        ctx.strokeStyle = "rgba(139, 195, 74, 0.45)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, 114, 28, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#c8e6c9";
        ctx.font = "bold 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const arrow = dir === 1 ? "WIND →" : "← WIND";
        ctx.fillText(arrow, bx + 57, by + 14);
        ctx.restore();
    }

    drawCanopyFoliage(ctx) {
        ctx.save();
        // Thick hanging vines from top edge
        const vinePositions = [0.08, 0.22, 0.78, 0.92];
        for (let i = 0; i < vinePositions.length; i++) {
            const vx = this.width * vinePositions[i];
            const sway = Math.sin(this.elapsedTime * 1.4 + i) * 8;
            const len = 95 + (i % 2) * 35;

            ctx.strokeStyle = "#1b4223";
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(vx, 0);
            ctx.quadraticCurveTo(vx + sway * 0.5, len * 0.5, vx + sway, len);
            ctx.stroke();

            ctx.fillStyle = "#2d6a36";
            for (let y = 24; y < len; y += 22) {
                const t = y / len;
                ctx.beginPath();
                ctx.ellipse(vx + sway * t + (y % 44 === 0 ? 7 : -7), y, 8, 4, 0.4, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Dense upper canopy framing
        ctx.fillStyle = "rgba(14, 34, 20, 0.75)";
        for (let x = 0; x <= this.width; x += 85) {
            ctx.beginPath();
            ctx.arc(x, 6, 52, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    drawSkyAndBackground(ctx, groundY) {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
        if (this.currentLevel === 0) {
            const topY = 120;
            const span = Math.max(220, groundY - 60 - topY);
            const step = span / 4;

            // Practice Mode: 3 stable branches + 2 unstable branches + safe ground
            this.branches = [
                this.createBranch(trunk.cx - 115, groundY - 55, 230, "center", "stable"),
                this.createBranch(trunk.left - 175, groundY - 55 - step, 190, "left", "unstable"),
                this.createBranch(trunk.right - 15, groundY - 55 - step * 2, 190, "right", "stable"),
                this.createBranch(trunk.left - 175, groundY - 55 - step * 3, 190, "left", "unstable"),
                this.createBranch(trunk.cx - 95, topY, 190, "center", "stable")
            ];

            this.finishPoint = { x: trunk.cx, y: topY, radius: 34 };
            return;
        }

        if (this.currentLevel === 1) {
            skyGrad.addColorStop(0, "#2f6b47");
            skyGrad.addColorStop(0.45, "#4c9158");
            skyGrad.addColorStop(0.85, "#74b56a");
            skyGrad.addColorStop(1, "#a2d179");
        } else if (this.currentLevel === 3) {
            skyGrad.addColorStop(0, "#0b1a13");
            skyGrad.addColorStop(0.45, "#142e21");
            skyGrad.addColorStop(0.85, "#1e422e");
            skyGrad.addColorStop(1, "#2a573b");
        } else if (this.currentLevel === 4) {
            skyGrad.addColorStop(0, "#13294b");
            skyGrad.addColorStop(0.42, "#2c5282");
            skyGrad.addColorStop(0.78, "#d97757");
            skyGrad.addColorStop(1, "#f6ad55");
        } else {
            skyGrad.addColorStop(0, "#193c2b");
            skyGrad.addColorStop(0.45, "#2b5c3b");
            skyGrad.addColorStop(0.85, "#467a4b");
            skyGrad.addColorStop(1, "#6b9c63");
        }

        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, this.width, this.height);

        const sunX = this.width * 0.18;
        const sunY = this.height * 0.1;
        const sunGlow = ctx.createRadialGradient(
            sunX, sunY, 10,
            sunX, sunY, Math.max(this.width, this.height) * 0.55
        );
        sunGlow.addColorStop(0, "rgba(255, 244, 184, 0.38)");
        sunGlow.addColorStop(0.4, "rgba(218, 238, 150, 0.14)");
        sunGlow.addColorStop(1, "rgba(43, 92, 59, 0)");

        ctx.fillStyle = sunGlow;
        ctx.fillRect(0, 0, this.width, groundY);

        if (this.currentLevel === 4) {
            this.drawSummitBackdrop(ctx, groundY);
        }
    }

    drawSummitBackdrop(ctx, groundY) {
        // Distant mountain silhouettes
        ctx.fillStyle = "rgba(26, 38, 66, 0.55)";
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.lineTo(this.width * 0.18, groundY - 190);
        ctx.lineTo(this.width * 0.36, groundY - 95);
        ctx.lineTo(this.width * 0.55, groundY - 230);
        ctx.lineTo(this.width * 0.76, groundY - 110);
        ctx.lineTo(this.width * 0.92, groundY - 200);
        ctx.lineTo(this.width, groundY - 130);
        ctx.lineTo(this.width, groundY);
        ctx.closePath();
        ctx.fill();

        // Drifting high-altitude clouds
        ctx.fillStyle = "rgba(255, 245, 235, 0.24)";
        for (let i = 0; i < 5; i++) {
            const cx = ((this.elapsedTime * (10 + i * 3) + i * 240) % (this.width + 180)) - 90;
            const cy = 70 + i * 55;
            ctx.beginPath();
            ctx.arc(cx, cy, 28, 0, Math.PI * 2);
            ctx.arc(cx + 26, cy - 8, 22, 0, Math.PI * 2);
            ctx.arc(cx + 48, cy + 2, 24, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    drawDistantForest(ctx, groundY) {
        ctx.fillStyle = "rgba(26, 62, 41, 0.55)";
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        for (let x = 0; x <= this.width; x += 40) {
            const hillY = groundY - 90 - Math.sin(x * 0.008) * 28 - Math.cos(x * 0.015) * 14;
            ctx.lineTo(x, hillY);
        }
        ctx.lineTo(this.width, groundY);
        ctx.closePath();
        ctx.fill();

        for (const tree of this.bgTrees) {
            const topY = groundY - this.height * tree.heightFactor * 0.55;
            ctx.fillStyle = tree.layer === 0 ? "rgba(22, 54, 35, 0.55)" : "rgba(29, 68, 43, 0.65)";
            ctx.fillRect(tree.x - tree.width * 0.25, topY, tree.width * 0.5, groundY - topY);

            ctx.beginPath();
            ctx.arc(tree.x, topY, tree.width * 1.15, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    drawSunbeams(ctx) {
        ctx.save();
        const pulse = 0.85 + Math.sin(this.elapsedTime * 0.9) * 0.15;
        const beams = [
            { x: this.width * 0.12, width: 110, skew: 180, alpha: 0.09 * pulse },
            { x: this.width * 0.28, width: 150, skew: 220, alpha: 0.07 * pulse },
            { x: this.width * 0.52, width: 95, skew: 190, alpha: 0.06 * pulse }
        ];

        for (const beam of beams) {
            const grad = ctx.createLinearGradient(beam.x, 0, beam.x + beam.skew, this.height * 0.85);
            grad.addColorStop(0, `rgba(255, 248, 195, ${beam.alpha})`);
            grad.addColorStop(0.7, `rgba(230, 245, 175, ${beam.alpha * 0.4})`);
            grad.addColorStop(1, "rgba(230, 245, 175, 0)");

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(beam.x, 0);
            ctx.lineTo(beam.x + beam.width, 0);
            ctx.lineTo(beam.x + beam.width + beam.skew, this.height);
            ctx.lineTo(beam.x + beam.skew * 0.7, this.height);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    }

    drawSurroundingTrees(ctx, groundY) {
        for (const tree of this.sideTrees) {
            const cx = this.width * tree.xRatio;
            const trunkTop = this.height * 0.22;

            const trunkGrad = ctx.createLinearGradient(cx - tree.width / 2, 0, cx + tree.width / 2, 0);
            trunkGrad.addColorStop(0, "#2f1f14");
            trunkGrad.addColorStop(0.5, "#462f1f");
            trunkGrad.addColorStop(1, "#26180f");
            ctx.fillStyle = trunkGrad;
            ctx.fillRect(cx - tree.width / 2, trunkTop, tree.width, groundY - trunkTop);

            ctx.fillStyle = tree.tint;
            ctx.beginPath();
            ctx.arc(cx, trunkTop, tree.canopyRadius, 0, Math.PI * 2);
            ctx.arc(cx - tree.canopyRadius * 0.55, trunkTop + 26, tree.canopyRadius * 0.72, 0, Math.PI * 2);
            ctx.arc(cx + tree.canopyRadius * 0.55, trunkTop + 22, tree.canopyRadius * 0.75, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "rgba(116, 184, 82, 0.28)";
            ctx.beginPath();
            ctx.arc(cx - 12, trunkTop - 16, tree.canopyRadius * 0.68, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    drawCentralTrunk(ctx, groundY) {
        const { cx, width: trunkWidth, left } = this.getTrunkBounds();
        const topY = this.cameraY - 60;
        const trunkHeight = groundY - topY;

        const barkGrad = ctx.createLinearGradient(left, 0, left + trunkWidth, 0);
        barkGrad.addColorStop(0, "#3b2314");
        barkGrad.addColorStop(0.25, "#5c3923");
        barkGrad.addColorStop(0.58, "#6f472c");
        barkGrad.addColorStop(0.85, "#4a2c19");
        barkGrad.addColorStop(1, "#2e1a0e");

        ctx.fillStyle = barkGrad;
        ctx.fillRect(left, topY, trunkWidth, trunkHeight);

        ctx.fillStyle = "#4a2c19";
        ctx.beginPath();
        ctx.moveTo(left - 28, groundY);
        ctx.quadraticCurveTo(left, groundY - 40, left + 12, groundY - 80);
        ctx.lineTo(left + trunkWidth - 12, groundY - 80);
        ctx.quadraticCurveTo(left + trunkWidth, groundY - 40, left + trunkWidth + 28, groundY);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "rgba(35, 19, 10, 0.45)";
        ctx.lineWidth = 3;
        for (let i = 1; i <= 4; i++) {
            const rx = left + (trunkWidth * i) / 5;
            ctx.beginPath();
            ctx.moveTo(rx, 0);
            for (let y = 40; y < groundY - 20; y += 60) {
                ctx.lineTo(rx + Math.sin(y * 0.03 + i) * 4, y);
            }
            ctx.stroke();
        }

        ctx.fillStyle = "rgba(78, 138, 56, 0.72)";
        ctx.beginPath();
        ctx.ellipse(left + trunkWidth * 0.25, groundY - 55, 18, 10, -0.2, 0, Math.PI * 2);
        ctx.ellipse(left + trunkWidth * 0.72, groundY * 0.55, 15, 9, 0.3, 0, Math.PI * 2);
        ctx.fill();

        const canopyColors = ["#1c4727", "#275e33", "#367a41"];
        const puffs = [
            { x: cx - trunkWidth * 1.1, y: 18, r: 85 },
            { x: cx + trunkWidth * 1.1, y: 22, r: 88 },
            { x: cx - trunkWidth * 0.45, y: -10, r: 95 },
            { x: cx + trunkWidth * 0.45, y: -8, r: 92 },
            { x: cx, y: 10, r: 78 }
        ];
        puffs.forEach((p, idx) => {
            ctx.fillStyle = canopyColors[idx % canopyColors.length];
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    drawBranches(ctx) {
        for (const branch of this.branches) {
            if (branch.state === "collapsed" && branch.collapseAlpha <= 0) continue;

            ctx.save();
            let offsetX = 0;
            let offsetY = branch.collapseY || 0;

            if (branch.state === "shaking") {
                offsetX = Math.sin(this.elapsedTime * 55) * 3.5;
                offsetY += Math.cos(this.elapsedTime * 42) * 1.5;
            }

            if (branch.state === "collapsed") {
                ctx.globalAlpha = branch.collapseAlpha;
            } else if (branch.disappearing) {
                if (branch.isHidden) {
                    ctx.globalAlpha = 0.22;
                } else if (branch.disappearTimer > 2.3) {
                    ctx.globalAlpha = 0.55 + Math.sin(this.elapsedTime * 22) * 0.35;
                }
            }

            const bx = branch.x + offsetX;
            const by = branch.y + offsetY;

            // Branch wood (distinct dry-amber tint for unstable branches)
            const grad = ctx.createLinearGradient(0, by, 0, by + 18);
            if (branch.type === "unstable") {
                grad.addColorStop(0, "#9c6b3b");
                grad.addColorStop(1, "#5e3819");
            } else if (this.currentLevel === 4) {
            skyGrad.addColorStop(0, "#13294b");
            skyGrad.addColorStop(0.42, "#2c5282");
            skyGrad.addColorStop(0.78, "#d97757");
            skyGrad.addColorStop(1, "#f6ad55");
        } else {
                grad.addColorStop(0, "#6d4429");
                grad.addColorStop(1, "#3b2213");
            }

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.roundRect(bx, by, branch.width, 18, 8);
            ctx.fill();

            if (branch.type === "unstable") {
                // Dry/warning top strip + crack lines
                ctx.fillStyle = "#c49a45";
                ctx.beginPath();
                ctx.roundRect(bx + 6, by, branch.width - 12, 4, 2);
                ctx.fill();

                const crackProgress = branch.state === "shaking"
                    ? Math.min(1, branch.shakeTimer / 1.25)
                    : 0.25;

                // Pulsing warning glow & icon when shaking
                if (branch.state === "shaking") {
                    const pulse = 0.4 + Math.abs(Math.sin(this.elapsedTime * 14)) * 0.5;
                    ctx.strokeStyle = `rgba(255, 110, 64, ${pulse})`;
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.roundRect(bx - 2, by - 2, branch.width + 4, 22, 9);
                    ctx.stroke();

                    ctx.fillStyle = `rgba(255, 138, 101, ${0.7 + pulse * 0.3})`;
                    ctx.font = "bold 16px system-ui, sans-serif";
                    ctx.textAlign = "center";
                    ctx.fillText("!", bx + branch.width * 0.5, by - 8 - Math.abs(Math.sin(this.elapsedTime * 10)) * 4);
                }

                ctx.strokeStyle = `rgba(36, 18, 8, ${0.45 + crackProgress * 0.5})`;
                ctx.lineWidth = 1.5 + crackProgress * 1.5;

                const midX = bx + branch.width * 0.5;
                ctx.beginPath();
                ctx.moveTo(midX - 18, by + 2);
                ctx.lineTo(midX - 12, by + 10);
                ctx.lineTo(midX - 16, by + 17);
                ctx.moveTo(midX + 14, by + 2);
                ctx.lineTo(midX + 8, by + 9);
                ctx.lineTo(midX + 15, by + 17);
                ctx.stroke();
            } else if (this.currentLevel === 4) {
            skyGrad.addColorStop(0, "#13294b");
            skyGrad.addColorStop(0.42, "#2c5282");
            skyGrad.addColorStop(0.78, "#d97757");
            skyGrad.addColorStop(1, "#f6ad55");
        } else {
                // Lush mossy top strip on stable branches
                ctx.fillStyle = "#53943c";
                ctx.beginPath();
                ctx.roundRect(bx + 6, by, branch.width - 12, 5, 3);
                ctx.fill();
            }

            ctx.restore();
        }
    }

    drawHealthPickups(ctx) {
        for (const pickup of this.healthPickups) {
            if (pickup.collected) continue;
            ctx.save();
            const bob = Math.sin(this.elapsedTime * 4) * 3;
            ctx.translate(pickup.x, pickup.y + bob);

            ctx.fillStyle = "rgba(102, 187, 106, 0.28)";
            ctx.beginPath();
            ctx.arc(0, 0, 15, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#ef5350";
            ctx.beginPath();
            ctx.arc(0, 0, 9, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#ffffff";
            ctx.fillRect(-5, -1.5, 10, 3);
            ctx.fillRect(-1.5, -5, 3, 10);
            ctx.restore();
        }
    }

    drawVines(ctx) {
        for (const vine of this.vines) {
            ctx.save();
            ctx.strokeStyle = "#3f7d32";
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(vine.anchorX, vine.anchorY);
            ctx.lineTo(vine.tipX, vine.tipY);
            ctx.stroke();

            // Leafy knot at tip
            ctx.fillStyle = "#7cb342";
            ctx.beginPath();
            ctx.arc(vine.tipX, vine.tipY, 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    drawSquirrels(ctx) {
        for (const sq of this.squirrels) {
            if (sq.branch.state === "collapsed") continue;
            ctx.save();
            ctx.translate(sq.x, sq.y);
            ctx.scale(sq.dir, 1);

            // Bushy tail
            ctx.fillStyle = "#b85d28";
            ctx.beginPath();
            ctx.ellipse(-10, -14, 8, 12, -0.5, 0, Math.PI * 2);
            ctx.fill();

            // Body
            ctx.fillStyle = "#d17336";
            ctx.beginPath();
            ctx.ellipse(0, -9, 9, 7, 0, 0, Math.PI * 2);
            ctx.fill();

            // Head & ear
            ctx.beginPath();
            ctx.arc(7, -14, 5.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(5, -18);
            ctx.lineTo(7, -23);
            ctx.lineTo(9, -18);
            ctx.fill();

            // Eye
            ctx.fillStyle = "#1f2933";
            ctx.beginPath();
            ctx.arc(9, -15, 1.3, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        }
    }

    drawSnakes(ctx) {
        for (const snake of this.snakes) {
            if (snake.branch.state === "collapsed") continue;
            ctx.save();
            const sway = Math.sin(this.elapsedTime * 4 + snake.phase) * 3;
            ctx.translate(snake.x, snake.y);

            // Coiled body
            ctx.fillStyle = "#4a7c36";
            ctx.beginPath();
            ctx.ellipse(0, -4, 13, 5, 0, 0, Math.PI * 2);
            ctx.fill();

            // Raised head
            ctx.strokeStyle = "#5c9442";
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(6, -5);
            ctx.quadraticCurveTo(10, -14, 7 + sway * 0.4, -17);
            ctx.stroke();

            ctx.fillStyle = "#7cb342";
            ctx.beginPath();
            ctx.arc(7 + sway * 0.4, -17, 4, 0, Math.PI * 2);
            ctx.fill();

            // Flickering tongue
            if (Math.sin(this.elapsedTime * 8 + snake.phase) > 0.3) {
                ctx.strokeStyle = "#ff5252";
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(10 + sway * 0.4, -17);
                ctx.lineTo(15 + sway * 0.4, -18);
                ctx.stroke();
            }
            ctx.restore();
        }
    }

    drawBirds(ctx) {
        for (const b of this.birds) {
            ctx.save();
            if (b.state === "warning") {
                const pulse = 0.5 + Math.abs(Math.sin(this.elapsedTime * 16)) * 0.5;
                ctx.fillStyle = `rgba(255, 82, 82, ${0.7 + pulse * 0.3})`;
                ctx.beginPath();
                ctx.arc(b.x, b.y, 12, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = "#ffffff";
                ctx.font = "bold 14px system-ui, sans-serif";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText("!", b.x, b.y);
            } else if (this.currentLevel === 4) {
            skyGrad.addColorStop(0, "#13294b");
            skyGrad.addColorStop(0.42, "#2c5282");
            skyGrad.addColorStop(0.78, "#d97757");
            skyGrad.addColorStop(1, "#f6ad55");
        } else {
                ctx.translate(b.x, b.y);
                ctx.scale(b.dir, 1);
                const wingY = Math.sin(this.elapsedTime * 16) * 8;

                // Body
                ctx.fillStyle = "#37474f";
                ctx.beginPath();
                ctx.ellipse(0, 0, 13, 7, 0, 0, Math.PI * 2);
                ctx.fill();

                // Wing
                ctx.strokeStyle = "#263238";
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(-4, 0);
                ctx.lineTo(2, -10 + wingY);
                ctx.stroke();

                // Beak
                ctx.fillStyle = "#ffb300";
                ctx.beginPath();
                ctx.moveTo(12, -2);
                ctx.lineTo(19, 0);
                ctx.lineTo(12, 2);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();
        }
    }

    drawFallingHazards(ctx) {
        for (const h of this.fallingHazards) {
            ctx.save();
            if (h.state === "warning") {
                const pulse = 0.5 + Math.abs(Math.sin(this.elapsedTime * 16)) * 0.5;
                ctx.strokeStyle = `rgba(255, 110, 64, ${0.28 * pulse})`;
                ctx.setLineDash([6, 6]);
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(h.x, h.y + 12);
                ctx.lineTo(h.x, h.y + 180);
                ctx.stroke();
                ctx.setLineDash([]);

                ctx.fillStyle = `rgba(255, 138, 101, ${0.75 + pulse * 0.25})`;
                ctx.beginPath();
                ctx.arc(h.x, h.y, 12, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = "#1b1008";
                ctx.font = "bold 14px system-ui, sans-serif";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText("!", h.x, h.y);
            } else if (h.kind === "coconut") {
                ctx.translate(h.x, h.y);
                ctx.rotate(h.rot);
                ctx.fillStyle = "#5c3317";
                ctx.beginPath();
                ctx.arc(0, 0, 12, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = "#2b1608";
                ctx.beginPath();
                ctx.arc(-3, -3, 1.8, 0, Math.PI * 2);
                ctx.arc(3, -3, 1.8, 0, Math.PI * 2);
                ctx.arc(0, 2, 1.8, 0, Math.PI * 2);
                ctx.fill();
            } else if (this.currentLevel === 4) {
            skyGrad.addColorStop(0, "#13294b");
            skyGrad.addColorStop(0.42, "#2c5282");
            skyGrad.addColorStop(0.78, "#d97757");
            skyGrad.addColorStop(1, "#f6ad55");
        } else {
                ctx.translate(h.x, h.y);
                ctx.rotate(h.rot);
                ctx.fillStyle = "#7a4b2a";
                ctx.strokeStyle = "#3b2213";
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.roundRect(-14, -5, 28, 10, 3);
                ctx.fill();
                ctx.stroke();
            }
            ctx.restore();
        }
    }

    drawFinishPoint(ctx) {
        if (!this.finishPoint) return;

        const { x, y, radius } = this.finishPoint;
        const pulse = 1 + Math.sin(this.elapsedTime * 3.5) * 0.08;

        // Glowing aura
        const glow = ctx.createRadialGradient(x, y - 22, 4, x, y - 22, radius * 1.45 * pulse);
        glow.addColorStop(0, "rgba(255, 241, 118, 0.75)");
        glow.addColorStop(0.5, "rgba(255, 213, 79, 0.3)");
        glow.addColorStop(1, "rgba(255, 213, 79, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y - 22, radius * 1.45 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Flag pole
        ctx.strokeStyle = "#fff8e1";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - 46);
        ctx.stroke();

        // Golden banner flag
        ctx.fillStyle = "#ffca28";
        ctx.beginPath();
        ctx.moveTo(x, y - 46);
        ctx.lineTo(x + 34, y - 36);
        ctx.lineTo(x, y - 26);
        ctx.closePath();
        ctx.fill();

        // Label
        ctx.fillStyle = "#fffde7";
        ctx.font = "bold 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(this.currentLevel === 4 ? "SUMMIT" : "FINISH", x, y - 54);
    }

    drawGroundAndFoliage(ctx, groundY) {
        const mistGrad = ctx.createLinearGradient(0, groundY - 45, 0, groundY);
        mistGrad.addColorStop(0, "rgba(180, 225, 185, 0)");
        mistGrad.addColorStop(1, "rgba(180, 225, 185, 0.16)");
        ctx.fillStyle = mistGrad;
        ctx.fillRect(0, groundY - 45, this.width, 45);

        const floorGrad = ctx.createLinearGradient(0, groundY, 0, this.height);
        floorGrad.addColorStop(0, "#2f5728");
        floorGrad.addColorStop(0.25, "#243d1d");
        floorGrad.addColorStop(1, "#162411");
        ctx.fillStyle = floorGrad;
        ctx.fillRect(0, groundY, this.width, this.height - groundY);

        const bushCount = Math.ceil(this.width / 90) + 1;
        for (let i = 0; i < bushCount; i++) {
            const bx = i * 90;
            ctx.fillStyle = i % 2 === 0 ? "#2b5e2e" : "#377338";
            ctx.beginPath();
            ctx.arc(bx, groundY + 6, 36, Math.PI, 0);
            ctx.arc(bx + 28, groundY + 10, 26, Math.PI, 0);
            ctx.fill();
        }
    }

    drawMotes(ctx) {
        ctx.save();
        for (const mote of this.motes) {
            const flicker = 0.65 + Math.sin(this.elapsedTime * 2.5 + mote.phase) * 0.35;
            ctx.fillStyle = `rgba(255, 246, 179, ${mote.alpha * flicker})`;
            ctx.beginPath();
            ctx.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    drawLeaves(ctx) {
        for (const leaf of this.leaves) {
            ctx.save();
            ctx.translate(leaf.x, leaf.y);
            ctx.rotate(leaf.rotation);
            ctx.globalAlpha = leaf.alpha;
            ctx.fillStyle = leaf.color;

            ctx.beginPath();
            ctx.ellipse(0, 0, leaf.size, leaf.size * 0.52, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = "rgba(25, 45, 18, 0.35)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(-leaf.size * 0.7, 0);
            ctx.lineTo(leaf.size * 0.7, 0);
            ctx.stroke();

            ctx.restore();
        }
    }

    gameLoop(timestamp) {
        if (!this.isRunning) return;

        const deltaTime = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;

        this.update(deltaTime);
        this.render();

        requestAnimationFrame(this.gameLoop);
    }
}

window.addEventListener("DOMContentLoaded", () => {
    const game = new TreeClimberGame("gameCanvas");
    game.init();
});
