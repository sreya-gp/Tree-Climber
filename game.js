/**
 * Tree Climber - Forest Environment & Core Game Loop
 */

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

        this.leaves = [];
        this.motes = [];
        this.bgTrees = [];
        this.sideTrees = [];

        this.handleResize = this.handleResize.bind(this);
        this.gameLoop = this.gameLoop.bind(this);
    }

    init() {
        this.handleResize();
        this.initEnvironment();
        window.addEventListener("resize", this.handleResize);

        this.isRunning = true;
        this.lastTime = performance.now();
        requestAnimationFrame(this.gameLoop);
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
    }

    buildStaticTrees() {
        // Distant silhouette trees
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

        // Midground flanking trees on left and right
        this.sideTrees = [
            { xRatio: 0.06, width: 54, canopyRadius: 95, tint: "#1d4428" },
            { xRatio: 0.17, width: 42, canopyRadius: 78, tint: "#235230" },
            { xRatio: 0.83, width: 44, canopyRadius: 82, tint: "#235230" },
            { xRatio: 0.94, width: 58, canopyRadius: 98, tint: "#1d4428" }
        ];
    }

    update(deltaTime) {
        const dt = Math.min(deltaTime, 0.05);
        this.elapsedTime += dt;

        // Update falling leaves
        for (const leaf of this.leaves) {
            leaf.y += leaf.speedY * dt;
            leaf.x += Math.sin(this.elapsedTime * leaf.swayFreq + leaf.phase) * leaf.swayAmp * dt;
            leaf.rotation += leaf.rotSpeed * dt;

            if (leaf.y - leaf.size > this.height) {
                leaf.y = -leaf.size * 2;
                leaf.x = Math.random() * this.width;
            }
            if (leaf.x < -30) leaf.x = this.width + 20;
            if (leaf.x > this.width + 30) leaf.x = -20;
        }

        // Update sunlight dust motes
        for (const mote of this.motes) {
            mote.y += mote.speedY * dt;
            mote.x += (mote.speedX + Math.sin(this.elapsedTime + mote.phase) * 6) * dt;

            if (mote.y < -10) {
                mote.y = this.height + 10;
                mote.x = Math.random() * this.width;
            }
        }
    }

    render() {
        const ctx = this.ctx;
        const groundY = this.height - Math.max(64, Math.floor(this.height * 0.11));

        this.drawSkyAndBackground(ctx, groundY);
        this.drawDistantForest(ctx, groundY);
        this.drawSunbeams(ctx);
        this.drawSurroundingTrees(ctx, groundY);
        this.drawCentralTrunk(ctx, groundY);
        this.drawGroundAndFoliage(ctx, groundY);
        this.drawMotes(ctx);
        this.drawLeaves(ctx);
    }

    drawSkyAndBackground(ctx, groundY) {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
        skyGrad.addColorStop(0, "#193c2b");
        skyGrad.addColorStop(0.45, "#2b5c3b");
        skyGrad.addColorStop(0.85, "#467a4b");
        skyGrad.addColorStop(1, "#6b9c63");

        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, this.width, this.height);

        // Soft upper-left sun glow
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
    }

    drawDistantForest(ctx, groundY) {
        // Far misty hills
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

        // Distant tree silhouettes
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

            // Trunk
            const trunkGrad = ctx.createLinearGradient(cx - tree.width / 2, 0, cx + tree.width / 2, 0);
            trunkGrad.addColorStop(0, "#2f1f14");
            trunkGrad.addColorStop(0.5, "#462f1f");
            trunkGrad.addColorStop(1, "#26180f");
            ctx.fillStyle = trunkGrad;
            ctx.fillRect(cx - tree.width / 2, trunkTop, tree.width, groundY - trunkTop);

            // Layered leafy canopy
            ctx.fillStyle = tree.tint;
            ctx.beginPath();
            ctx.arc(cx, trunkTop, tree.canopyRadius, 0, Math.PI * 2);
            ctx.arc(cx - tree.canopyRadius * 0.55, trunkTop + 26, tree.canopyRadius * 0.72, 0, Math.PI * 2);
            ctx.arc(cx + tree.canopyRadius * 0.55, trunkTop + 22, tree.canopyRadius * 0.75, 0, Math.PI * 2);
            ctx.fill();

            // Sunlit canopy highlight
            ctx.fillStyle = "rgba(116, 184, 82, 0.28)";
            ctx.beginPath();
            ctx.arc(cx - 12, trunkTop - 16, tree.canopyRadius * 0.68, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    drawCentralTrunk(ctx, groundY) {
        const trunkWidth = Math.min(180, Math.max(115, this.width * 0.16));
        const cx = this.width / 2;
        const left = cx - trunkWidth / 2;

        // Main trunk body with bark shading
        const barkGrad = ctx.createLinearGradient(left, 0, left + trunkWidth, 0);
        barkGrad.addColorStop(0, "#3b2314");
        barkGrad.addColorStop(0.25, "#5c3923");
        barkGrad.addColorStop(0.58, "#6f472c");
        barkGrad.addColorStop(0.85, "#4a2c19");
        barkGrad.addColorStop(1, "#2e1a0e");

        ctx.fillStyle = barkGrad;
        ctx.fillRect(left, 0, trunkWidth, groundY);

        // Flared roots at the base
        ctx.fillStyle = "#4a2c19";
        ctx.beginPath();
        ctx.moveTo(left - 28, groundY);
        ctx.quadraticCurveTo(left, groundY - 40, left + 12, groundY - 80);
        ctx.lineTo(left + trunkWidth - 12, groundY - 80);
        ctx.quadraticCurveTo(left + trunkWidth, groundY - 40, left + trunkWidth + 28, groundY);
        ctx.closePath();
        ctx.fill();

        // Bark ridges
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

        // Mossy patches on trunk
        ctx.fillStyle = "rgba(78, 138, 56, 0.72)";
        ctx.beginPath();
        ctx.ellipse(left + trunkWidth * 0.25, groundY - 55, 18, 10, -0.2, 0, Math.PI * 2);
        ctx.ellipse(left + trunkWidth * 0.72, groundY * 0.55, 15, 9, 0.3, 0, Math.PI * 2);
        ctx.fill();

        // Overhead canopy framing the top of the trunk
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

    drawGroundAndFoliage(ctx, groundY) {
        // Atmospheric ground mist
        const mistGrad = ctx.createLinearGradient(0, groundY - 45, 0, groundY);
        mistGrad.addColorStop(0, "rgba(180, 225, 185, 0)");
        mistGrad.addColorStop(1, "rgba(180, 225, 185, 0.16)");
        ctx.fillStyle = mistGrad;
        ctx.fillRect(0, groundY - 45, this.width, 45);

        // Forest floor
        const floorGrad = ctx.createLinearGradient(0, groundY, 0, this.height);
        floorGrad.addColorStop(0, "#2f5728");
        floorGrad.addColorStop(0.25, "#243d1d");
        floorGrad.addColorStop(1, "#162411");
        ctx.fillStyle = floorGrad;
        ctx.fillRect(0, groundY, this.width, this.height - groundY);

        // Lush foreground bushes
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
