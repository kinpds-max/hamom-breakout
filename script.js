/**
 * Premium Breakout Game Script
 * Developed for: 하맘컨텐츠 (1660-1195)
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
            ballRadius: 7,
            brickRowCount: 5,
            brickColumnCount: 7,
            brickPadding: 10,
            brickOffsetTop: 40,
            brickOffsetLeft: 30,
            colors: ['#ff2d55', '#ff9f0a', '#ffd60a', '#30d158', '#007aff']
        };

        // Game State
        this.score = 0;
        this.stage = 1;
        this.lives = 3;
        this.isGameOver = true;
        this.isVictory = false;

        // Entities
        this.paddle = { x: 0, y: 0 };
        this.ball = { x: 0, y: 0, dx: 0, dy: 0 };
        this.bricks = [];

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
        // Set canvas internal resolution to match displayed size
        const rect = this.canvas.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;

        this.config.brickWidth = (this.canvas.width - (this.config.brickOffsetLeft * 2) - (this.config.brickPadding * (this.config.brickColumnCount - 1))) / this.config.brickColumnCount;
        this.config.brickHeight = 24;

        this.paddle.x = (this.canvas.width - this.config.paddleWidth) / 2;
        this.paddle.y = this.canvas.height - 40;
    }

    resetBallAndPaddle() {
        this.paddle.x = (this.canvas.width - this.config.paddleWidth) / 2;
        this.ball.x = this.canvas.width / 2;
        this.ball.y = this.paddle.y - this.config.ballRadius - 5;
        this.ball.dx = (Math.random() - 0.5) * 4;
        this.ball.dy = -4 - (this.stage * 0.5); // Increase speed with stages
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
        const moveHandler = (e) => {
            if (this.isGameOver) return;
            let relativeX;
            if (e.touches) {
                relativeX = e.touches[0].clientX - this.canvas.offsetLeft;
            } else {
                relativeX = e.clientX - this.canvas.getBoundingClientRect().left;
            }
            
            if (relativeX > 0 && relativeX < this.canvas.width) {
                this.paddle.x = relativeX - this.config.paddleWidth / 2;
                
                // Keep paddle in bounds
                if (this.paddle.x < 0) this.paddle.x = 0;
                if (this.paddle.x > this.canvas.width - this.config.paddleWidth) {
                    this.paddle.x = this.canvas.width - this.config.paddleWidth;
                }
            }
        };

        this.canvas.addEventListener("mousemove", moveHandler);
        this.canvas.addEventListener("touchmove", (e) => {
            moveHandler(e);
            e.preventDefault();
        }, { passive: false });

        this.startBtn.addEventListener('click', () => this.startGame());
        window.addEventListener('resize', () => this.resize());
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
        this.updateUI();
    }

    collisionDetection() {
        let activeBricks = 0;
        for (let c = 0; c < this.config.brickColumnCount; c++) {
            for (let r = 0; r < this.config.brickRowCount; r++) {
                const b = this.bricks[c][r];
                if (b.status === 1) {
                    activeBricks++;
                    if (
                        this.ball.x > b.x &&
                        this.ball.x < b.x + this.config.brickWidth &&
                        this.ball.y > b.y &&
                        this.ball.y < b.y + this.config.brickHeight
                    ) {
                        this.ball.dy = -this.ball.dy;
                        b.status = 0;
                        this.score += 10;
                        this.updateUI();
                        
                        // Small acceleration
                        this.ball.dx *= 1.01;
                        this.ball.dy *= 1.01;
                    }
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
        // Show stage break? Or just continue
    }

    updateUI() {
        this.scoreElement.textContent = this.score;
        this.stageElement.textContent = this.stage;
        
        // Update lives dots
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

    drawBall() {
        this.ctx.beginPath();
        this.ctx.arc(this.ball.x, this.ball.y, this.config.ballRadius, 0, Math.PI * 2);
        this.ctx.fillStyle = "#ffffff";
        this.ctx.fill();
        
        // Glow effect
        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = "#ffffff";
        this.ctx.closePath();
    }

    drawPaddle() {
        const radius = 6;
        this.ctx.beginPath();
        this.ctx.roundRect(this.paddle.x, this.paddle.y, this.config.paddleWidth, this.config.paddleHeight, radius);
        
        const gradient = this.ctx.createLinearGradient(this.paddle.x, 0, this.paddle.x + this.config.paddleWidth, 0);
        gradient.addColorStop(0, '#7c3aed');
        gradient.addColorStop(1, '#06b6d4');
        
        this.ctx.fillStyle = gradient;
        this.ctx.fill();
        
        // Glow effect
        this.ctx.shadowBlur = 15;
        this.ctx.shadowColor = "rgba(124, 58, 237, 0.5)";
        this.ctx.closePath();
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
                    
                    // Subtle glass effect on bricks
                    this.ctx.strokeStyle = "rgba(255,255,255,0.2)";
                    this.ctx.stroke();
                    this.ctx.closePath();
                }
            }
        }
        // Reset shadow for other drawings
        this.ctx.shadowBlur = 0;
    }

    draw() {
        if (this.isGameOver) return;

        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.drawBricks();
        this.drawBall();
        this.drawPaddle();
        this.collisionDetection();

        // Wall collisions
        if (this.ball.x + this.ball.dx > this.canvas.width - this.config.ballRadius || this.ball.x + this.ball.dx < this.config.ballRadius) {
            this.ball.dx = -this.ball.dx;
        }
        if (this.ball.y + this.ball.dy < this.config.ballRadius) {
            this.ball.dy = -this.ball.dy;
        } else if (this.ball.y + this.ball.dy > this.paddle.y - this.config.ballRadius) {
            // Paddle collision
            if (this.ball.x > this.paddle.x && this.ball.x < this.paddle.x + this.config.paddleWidth) {
                // Change angle based on where it hits the paddle
                let hitPoint = (this.ball.x - (this.paddle.x + this.config.paddleWidth / 2)) / (this.config.paddleWidth / 2);
                this.ball.dx = hitPoint * 5;
                this.ball.dy = -Math.abs(this.ball.dy);
            } else if (this.ball.y + this.ball.dy > this.canvas.height - this.config.ballRadius) {
                // Out of bounds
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
