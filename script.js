/**
 * Premium Breakout Game Script (v2.0)
 * Developed for: 하맘컨텐츠 (1660-1195)
 * Features: Keyboard control, Power-up items (Missile, Wide Paddle, Multi-ball, Extra Life)
 */

class BreakoutGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.overlay = document.getElementById('overlay');
        this.startBtn = document.getElementById('start-btn');
        this.scoreElement = document.getElementById('score-value');
        this.stageElement = document.getElementById('stage-value');
        this.livesContainer = document.getElementById('lives-container');
        this.overlayTitle = document.getElementById('overlay-title');
        this.overlayMessage = document.getElementById('overlay-message');

        // Game Configuration
        this.config = {
            paddleWidth: 100,
            paddleHeight: 12,
            paddleSpeed: 8,
            ballRadius: 7,
            brickRowCount: 5,
            brickColumnCount: 7,
            brickPadding: 10,
            brickOffsetTop: 40,
            brickOffsetLeft: 30,
            colors: ['#ff2d55', '#ff9f0a', '#ffd60a', '#30d158', '#007aff'],
            itemDropRate: 0.25, // 25% chance per brick
            missileSpeed: 8,
            itemFallSpeed: 2
        };

        // Game State
        this.score = 0;
        this.stage = 1;
        this.lives = 3;
        this.isGameOver = true;
        this.isVictory = false;

        // Keyboard State
        this.keys = { left: false, right: false, space: false };

        // Entities
        this.paddle = { x: 0, y: 0, width: this.config.paddleWidth };
        this.ball = { x: 0, y: 0, dx: 0, dy: 0 };
        this.bricks = [];

        // Power-up System
        this.items = [];       // Falling power-up items
        this.missiles = [];    // Active missiles
        this.particles = [];   // Visual particles
        this.activePowerUps = {};

        // Item Types
        this.itemTypes = [
            { type: 'missile',    label: '🚀', color: '#ff2d55', name: '미사일' },
            { type: 'wide',      label: '⬅➡', color: '#30d158', name: '패들 확장' },
            { type: 'multiball', label: '⚾',  color: '#007aff', name: '멀티볼' },
            { type: 'extralife', label: '❤️',  color: '#ff375f', name: '생명 +1' },
            { type: 'fireball',  label: '🔥',  color: '#ff9f0a', name: '파이어볼' },
        ];

        // Extra balls for multiball
        this.extraBalls = [];
        this.isFireball = false;
        this.fireballTimer = 0;

        // Notification queue
        this.notifications = [];

        this.init();
        this.addEventListeners();
    }

    init() {
        this.resize();
        this.resetBallAndPaddle();
        this.createBricks();
        this.updateUI();
    }

    resize() {
        const rect = this.canvas.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;

        this.config.brickWidth = (this.canvas.width - (this.config.brickOffsetLeft * 2) - (this.config.brickPadding * (this.config.brickColumnCount - 1))) / this.config.brickColumnCount;
        this.config.brickHeight = 24;

        this.paddle.x = (this.canvas.width - this.paddle.width) / 2;
        this.paddle.y = this.canvas.height - 40;
    }

    resetBallAndPaddle() {
        this.paddle.width = this.config.paddleWidth;
        this.paddle.x = (this.canvas.width - this.paddle.width) / 2;
        this.ball.x = this.canvas.width / 2;
        this.ball.y = this.paddle.y - this.config.ballRadius - 5;
        this.ball.dx = (Math.random() - 0.5) * 4;
        this.ball.dy = -4 - (this.stage * 0.5);
        this.extraBalls = [];
        this.missiles = [];
        this.items = [];
        this.isFireball = false;
        this.fireballTimer = 0;
        this.activePowerUps = {};
    }

    createBricks() {
        this.bricks = [];
        for (let c = 0; c < this.config.brickColumnCount; c++) {
            this.bricks[c] = [];
            for (let r = 0; r < this.config.brickRowCount; r++) {
                this.bricks[c][r] = { x: 0, y: 0, status: 1, color: this.config.colors[r] };
            }
        }
    }

    addEventListeners() {
        // Mouse control
        const moveHandler = (e) => {
            if (this.isGameOver) return;
            let relativeX;
            if (e.touches) {
                relativeX = e.touches[0].clientX - this.canvas.getBoundingClientRect().left;
            } else {
                relativeX = e.clientX - this.canvas.getBoundingClientRect().left;
            }
            if (relativeX > 0 && relativeX < this.canvas.width) {
                this.paddle.x = relativeX - this.paddle.width / 2;
                this.clampPaddle();
            }
        };
        this.canvas.addEventListener("mousemove", moveHandler);
        this.canvas.addEventListener("touchmove", (e) => {
            moveHandler(e);
            e.preventDefault();
        }, { passive: false });

        // Keyboard control
        document.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.left = true;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.right = true;
            if (e.key === ' ') {
                e.preventDefault();
                this.keys.space = true;
                // Fire missile if power-up is active
                if (this.activePowerUps.missile && !this.isGameOver) {
                    this.fireMissile();
                }
                // Start game if overlay is showing
                if (this.isGameOver) {
                    this.startGame();
                }
            }
        });
        document.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.left = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.right = false;
            if (e.key === ' ') this.keys.space = false;
        });

        this.startBtn.addEventListener('click', () => this.startGame());
        window.addEventListener('resize', () => this.resize());
    }

    clampPaddle() {
        if (this.paddle.x < 0) this.paddle.x = 0;
        if (this.paddle.x > this.canvas.width - this.paddle.width) {
            this.paddle.x = this.canvas.width - this.paddle.width;
        }
    }

    startGame() {
        if (this.isGameOver || this.isVictory) {
            this.resetGame();
        }
        this.isGameOver = false;
        this.isVictory = false;
        this.overlay.classList.add('hide');
        this.draw();
    }

    resetGame() {
        this.score = 0;
        this.stage = 1;
        this.lives = 3;
        this.createBricks();
        this.resetBallAndPaddle();
        this.particles = [];
        this.notifications = [];
        this.updateUI();
    }

    // ========================
    //  Power-Up Item System
    // ========================
    
    spawnItem(x, y) {
        if (Math.random() > this.config.itemDropRate) return;
        const itemType = this.itemTypes[Math.floor(Math.random() * this.itemTypes.length)];
        this.items.push({
            x: x,
            y: y,
            width: 26,
            height: 26,
            dy: this.config.itemFallSpeed,
            ...itemType,
            alpha: 1,
            rotation: 0
        });
    }

    applyPowerUp(item) {
        switch (item.type) {
            case 'missile':
                this.activePowerUps.missile = true;
                this.activePowerUps.missileCount = (this.activePowerUps.missileCount || 0) + 5;
                this.showNotification('🚀 미사일 x5! (SPACE로 발사)');
                break;
            case 'wide':
                this.paddle.width = Math.min(this.config.paddleWidth * 1.8, this.canvas.width * 0.4);
                this.clampPaddle();
                this.showNotification('⬅➡ 패들 확장!');
                // Reset paddle after 10 seconds
                clearTimeout(this.activePowerUps.wideTimer);
                this.activePowerUps.wideTimer = setTimeout(() => {
                    this.paddle.width = this.config.paddleWidth;
                    this.clampPaddle();
                }, 10000);
                break;
            case 'multiball':
                this.spawnExtraBalls();
                this.showNotification('⚾ 멀티볼!');
                break;
            case 'extralife':
                this.lives = Math.min(this.lives + 1, 5);
                this.updateUI();
                this.showNotification('❤️ 생명 +1!');
                break;
            case 'fireball':
                this.isFireball = true;
                this.fireballTimer = 300; // 5 seconds at ~60fps
                this.showNotification('🔥 파이어볼! 벽돌 관통!');
                break;
        }
    }

    spawnExtraBalls() {
        for (let i = 0; i < 2; i++) {
            this.extraBalls.push({
                x: this.ball.x,
                y: this.ball.y,
                dx: (Math.random() - 0.5) * 6,
                dy: -Math.abs(this.ball.dy) * (0.8 + Math.random() * 0.4)
            });
        }
    }

    fireMissile() {
        if (!this.activePowerUps.missileCount || this.activePowerUps.missileCount <= 0) {
            this.activePowerUps.missile = false;
            return;
        }
        this.activePowerUps.missileCount--;
        if (this.activePowerUps.missileCount <= 0) {
            this.activePowerUps.missile = false;
        }
        // Fire two missiles from paddle
        const mx1 = this.paddle.x + 10;
        const mx2 = this.paddle.x + this.paddle.width - 10;
        const my = this.paddle.y - 5;
        this.missiles.push({ x: mx1, y: my, dy: -this.config.missileSpeed });
        this.missiles.push({ x: mx2, y: my, dy: -this.config.missileSpeed });
    }

    showNotification(text) {
        this.notifications.push({ text, alpha: 1, y: this.canvas.height / 2 });
    }

    // ========================
    //  Particle System
    // ========================

    spawnParticles(x, y, color, count = 8) {
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x, y,
                dx: (Math.random() - 0.5) * 6,
                dy: (Math.random() - 0.5) * 6,
                radius: Math.random() * 3 + 1,
                color: color,
                alpha: 1,
                decay: 0.02 + Math.random() * 0.02
            });
        }
    }

    updateParticles() {
        this.particles = this.particles.filter(p => {
            p.x += p.dx;
            p.y += p.dy;
            p.alpha -= p.decay;
            return p.alpha > 0;
        });
    }

    drawParticles() {
        this.particles.forEach(p => {
            this.ctx.save();
            this.ctx.globalAlpha = p.alpha;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            this.ctx.fillStyle = p.color;
            this.ctx.fill();
            this.ctx.restore();
        });
    }

    // ========================
    //  Collision Detection
    // ========================
    
    collisionDetection() {
        let activeBricks = 0;
        const allBalls = [this.ball, ...this.extraBalls];

        for (let c = 0; c < this.config.brickColumnCount; c++) {
            for (let r = 0; r < this.config.brickRowCount; r++) {
                const b = this.bricks[c][r];
                if (b.status === 1) {
                    activeBricks++;

                    // Check all balls
                    for (const ball of allBalls) {
                        if (
                            ball.x > b.x &&
                            ball.x < b.x + this.config.brickWidth &&
                            ball.y > b.y &&
                            ball.y < b.y + this.config.brickHeight
                        ) {
                            if (!this.isFireball) {
                                ball.dy = -ball.dy;
                            }
                            b.status = 0;
                            activeBricks--;
                            this.score += 10;
                            this.updateUI();
                            this.spawnParticles(b.x + this.config.brickWidth / 2, b.y + this.config.brickHeight / 2, b.color);
                            this.spawnItem(b.x + this.config.brickWidth / 2, b.y + this.config.brickHeight);

                            // Small acceleration
                            ball.dx *= 1.005;
                            ball.dy *= 1.005;
                            break;
                        }
                    }

                    // Check missiles
                    this.missiles = this.missiles.filter(m => {
                        if (b.status === 1 &&
                            m.x > b.x && m.x < b.x + this.config.brickWidth &&
                            m.y > b.y && m.y < b.y + this.config.brickHeight
                        ) {
                            b.status = 0;
                            activeBricks--;
                            this.score += 10;
                            this.updateUI();
                            this.spawnParticles(b.x + this.config.brickWidth / 2, b.y + this.config.brickHeight / 2, '#ff2d55', 12);
                            this.spawnItem(b.x + this.config.brickWidth / 2, b.y + this.config.brickHeight);
                            return false; // Remove missile
                        }
                        return true;
                    });
                }
            }
        }

        if (activeBricks === 0) {
            this.nextStage();
        }
    }

    nextStage() {
        this.stage++;
        this.createBricks();
        this.resetBallAndPaddle();
        this.updateUI();
        this.showNotification(`🎉 STAGE ${this.stage}!`);
    }

    updateUI() {
        this.scoreElement.textContent = this.score;
        this.stageElement.textContent = this.stage;

        this.livesContainer.innerHTML = '';
        for (let i = 0; i < this.lives; i++) {
            const dot = document.createElement('span');
            dot.className = 'life-dot';
            this.livesContainer.appendChild(dot);
        }
    }

    endGame(victory = false) {
        this.isGameOver = true;
        this.overlay.classList.remove('hide');

        if (victory) {
            this.overlayTitle.textContent = "VICTORY!";
            this.overlayMessage.textContent = `축하합니다! ${this.score}점을 획득했습니다.`;
        } else {
            this.overlayTitle.textContent = "GAME OVER";
            this.overlayMessage.textContent = `최종 점수: ${this.score}점. 다시 도전하시겠습니까?`;
        }
        this.startBtn.textContent = "다시 시작";
    }

    // ========================
    //  Drawing Functions
    // ========================

    drawBall() {
        const drawOneBall = (b, isExtra = false) => {
            this.ctx.save();
            this.ctx.beginPath();
            this.ctx.arc(b.x, b.y, this.config.ballRadius, 0, Math.PI * 2);
            
            if (this.isFireball) {
                this.ctx.fillStyle = '#ff9f0a';
                this.ctx.shadowBlur = 20;
                this.ctx.shadowColor = '#ff6600';
            } else {
                this.ctx.fillStyle = isExtra ? '#06b6d4' : '#ffffff';
                this.ctx.shadowBlur = 10;
                this.ctx.shadowColor = isExtra ? '#06b6d4' : '#ffffff';
            }
            this.ctx.fill();
            this.ctx.closePath();
            this.ctx.restore();
        };

        drawOneBall(this.ball);
        this.extraBalls.forEach(b => drawOneBall(b, true));
    }

    drawPaddle() {
        const radius = 6;
        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.roundRect(this.paddle.x, this.paddle.y, this.paddle.width, this.config.paddleHeight, radius);

        const gradient = this.ctx.createLinearGradient(this.paddle.x, 0, this.paddle.x + this.paddle.width, 0);
        gradient.addColorStop(0, '#7c3aed');
        gradient.addColorStop(1, '#06b6d4');

        this.ctx.fillStyle = gradient;
        this.ctx.fill();
        this.ctx.shadowBlur = 15;
        this.ctx.shadowColor = "rgba(124, 58, 237, 0.5)";
        this.ctx.closePath();
        this.ctx.restore();

        // Draw missile indicator on paddle
        if (this.activePowerUps.missile) {
            this.ctx.save();
            this.ctx.font = '10px Outfit';
            this.ctx.fillStyle = '#ff2d55';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(`🚀 x${this.activePowerUps.missileCount}`, this.paddle.x + this.paddle.width / 2, this.paddle.y - 6);
            this.ctx.restore();
        }
    }

    drawBricks() {
        for (let c = 0; c < this.config.brickColumnCount; c++) {
            for (let r = 0; r < this.config.brickRowCount; r++) {
                if (this.bricks[c][r].status === 1) {
                    const brickX = c * (this.config.brickWidth + this.config.brickPadding) + this.config.brickOffsetLeft;
                    const brickY = r * (this.config.brickHeight + this.config.brickPadding) + this.config.brickOffsetTop;
                    this.bricks[c][r].x = brickX;
                    this.bricks[c][r].y = brickY;

                    this.ctx.beginPath();
                    this.ctx.roundRect(brickX, brickY, this.config.brickWidth, this.config.brickHeight, 4);
                    this.ctx.fillStyle = this.bricks[c][r].color;
                    this.ctx.fill();
                    this.ctx.strokeStyle = "rgba(255,255,255,0.2)";
                    this.ctx.stroke();
                    this.ctx.closePath();
                }
            }
        }
        this.ctx.shadowBlur = 0;
    }

    drawItems() {
        this.items.forEach(item => {
            this.ctx.save();
            this.ctx.globalAlpha = item.alpha;
            
            // Glowing background circle
            this.ctx.beginPath();
            this.ctx.arc(item.x, item.y, item.width / 2 + 4, 0, Math.PI * 2);
            this.ctx.fillStyle = item.color + '33';
            this.ctx.fill();
            this.ctx.strokeStyle = item.color;
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
            this.ctx.closePath();

            // Item emoji
            this.ctx.font = '16px sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillStyle = '#fff';
            this.ctx.fillText(item.label, item.x, item.y);

            this.ctx.restore();
        });
    }

    drawMissiles() {
        this.missiles.forEach(m => {
            this.ctx.save();
            // Missile body
            this.ctx.beginPath();
            this.ctx.roundRect(m.x - 3, m.y - 10, 6, 16, 3);
            this.ctx.fillStyle = '#ff2d55';
            this.ctx.fill();
            this.ctx.shadowBlur = 10;
            this.ctx.shadowColor = '#ff2d55';
            this.ctx.closePath();
            
            // Missile trail
            this.ctx.beginPath();
            this.ctx.roundRect(m.x - 2, m.y + 6, 4, 8, 2);
            this.ctx.fillStyle = '#ffd60a';
            this.ctx.fill();
            this.ctx.closePath();
            this.ctx.restore();
        });
    }

    drawNotifications() {
        this.notifications = this.notifications.filter(n => {
            n.alpha -= 0.015;
            n.y -= 0.5;
            if (n.alpha <= 0) return false;

            this.ctx.save();
            this.ctx.globalAlpha = n.alpha;
            this.ctx.font = 'bold 20px Outfit, Noto Sans KR, sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillStyle = '#ffffff';
            this.ctx.shadowBlur = 10;
            this.ctx.shadowColor = '#7c3aed';
            this.ctx.fillText(n.text, this.canvas.width / 2, n.y);
            this.ctx.restore();
            return true;
        });
    }

    // ========================
    //  Main Game Loop
    // ========================

    updateKeyboardPaddle() {
        if (this.keys.left) {
            this.paddle.x -= this.config.paddleSpeed;
        }
        if (this.keys.right) {
            this.paddle.x += this.config.paddleSpeed;
        }
        this.clampPaddle();
    }

    updateItems() {
        this.items = this.items.filter(item => {
            item.y += item.dy;
            item.rotation += 0.05;

            // Check if paddle catches item
            if (
                item.y + item.height / 2 > this.paddle.y &&
                item.y - item.height / 2 < this.paddle.y + this.config.paddleHeight &&
                item.x + item.width / 2 > this.paddle.x &&
                item.x - item.width / 2 < this.paddle.x + this.paddle.width
            ) {
                this.applyPowerUp(item);
                this.spawnParticles(item.x, item.y, item.color, 10);
                return false;
            }
            // Remove if off screen
            return item.y < this.canvas.height + 20;
        });
    }

    updateMissiles() {
        this.missiles = this.missiles.filter(m => {
            m.y += m.dy;
            // Spawn trail particles
            if (Math.random() < 0.3) {
                this.spawnParticles(m.x, m.y + 10, '#ffd60a', 1);
            }
            return m.y > -20;
        });
    }

    updateExtraBalls() {
        this.extraBalls = this.extraBalls.filter(b => {
            // Wall collisions
            if (b.x + b.dx > this.canvas.width - this.config.ballRadius || b.x + b.dx < this.config.ballRadius) {
                b.dx = -b.dx;
            }
            if (b.y + b.dy < this.config.ballRadius) {
                b.dy = -b.dy;
            } else if (b.y + b.dy > this.paddle.y - this.config.ballRadius) {
                if (b.x > this.paddle.x && b.x < this.paddle.x + this.paddle.width) {
                    let hitPoint = (b.x - (this.paddle.x + this.paddle.width / 2)) / (this.paddle.width / 2);
                    b.dx = hitPoint * 5;
                    b.dy = -Math.abs(b.dy);
                } else if (b.y + b.dy > this.canvas.height - this.config.ballRadius) {
                    return false; // Extra balls just disappear
                }
            }
            b.x += b.dx;
            b.y += b.dy;
            return true;
        });
    }

    updateFireball() {
        if (this.isFireball) {
            this.fireballTimer--;
            if (this.fireballTimer <= 0) {
                this.isFireball = false;
            }
            // Trail particles for fireball
            if (Math.random() < 0.4) {
                this.spawnParticles(this.ball.x, this.ball.y, '#ff6600', 2);
            }
        }
    }

    draw() {
        if (this.isGameOver) return;

        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Update logic
        this.updateKeyboardPaddle();
        this.updateItems();
        this.updateMissiles();
        this.updateExtraBalls();
        this.updateParticles();
        this.updateFireball();

        // Draw everything
        this.drawBricks();
        this.drawItems();
        this.drawMissiles();
        this.drawParticles();
        this.drawBall();
        this.drawPaddle();
        this.drawNotifications();
        this.collisionDetection();

        // Main ball - wall collisions
        if (this.ball.x + this.ball.dx > this.canvas.width - this.config.ballRadius || this.ball.x + this.ball.dx < this.config.ballRadius) {
            this.ball.dx = -this.ball.dx;
        }
        if (this.ball.y + this.ball.dy < this.config.ballRadius) {
            this.ball.dy = -this.ball.dy;
        } else if (this.ball.y + this.ball.dy > this.paddle.y - this.config.ballRadius) {
            if (this.ball.x > this.paddle.x && this.ball.x < this.paddle.x + this.paddle.width) {
                let hitPoint = (this.ball.x - (this.paddle.x + this.paddle.width / 2)) / (this.paddle.width / 2);
                this.ball.dx = hitPoint * 5;
                this.ball.dy = -Math.abs(this.ball.dy);
            } else if (this.ball.y + this.ball.dy > this.canvas.height - this.config.ballRadius) {
                this.lives--;
                this.updateUI();
                if (!this.lives) {
                    this.endGame(false);
                } else {
                    this.resetBallAndPaddle();
                }
            }
        }

        this.ball.x += this.ball.dx;
        this.ball.y += this.ball.dy;

        requestAnimationFrame(() => this.draw());
    }
}

// Initialize the game when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.game = new BreakoutGame();
});
