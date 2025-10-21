// 游戏配置
const CONFIG = {
    TILE_SIZE: 20,
    GRID_WIDTH: 25,
    GRID_HEIGHT: 20,
    INITIAL_SPEED: 150,
    SPEED_INCREASE: 5,
    MIN_SPEED: 50
};

// 游戏状态
const GAME_STATE = {
    IDLE: 'idle',
    PLAYING: 'playing',
    PAUSED: 'paused',
    GAME_OVER: 'gameOver'
};

// 方向
const DIRECTION = {
    UP: { x: 0, y: -1 },
    DOWN: { x: 0, y: 1 },
    LEFT: { x: -1, y: 0 },
    RIGHT: { x: 1, y: 0 }
};

class SnakeGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.scoreElement = document.getElementById('score');
        this.highScoreElement = document.getElementById('highScore');
        this.finalScoreElement = document.getElementById('finalScore');
        this.gameOverScreen = document.getElementById('gameOver');
        this.startScreen = document.getElementById('startScreen');
        this.startBtn = document.getElementById('startBtn');
        this.restartBtn = document.getElementById('restartBtn');

        // 设置画布大小
        this.canvas.width = CONFIG.GRID_WIDTH * CONFIG.TILE_SIZE;
        this.canvas.height = CONFIG.GRID_HEIGHT * CONFIG.TILE_SIZE;

        // 初始化游戏状态
        this.state = GAME_STATE.IDLE;
        this.snake = [];
        this.direction = DIRECTION.RIGHT;
        this.nextDirection = DIRECTION.RIGHT;
        this.food = null;
        this.score = 0;
        this.highScore = this.loadHighScore();
        this.speed = CONFIG.INITIAL_SPEED;
        this.lastRenderTime = 0;

        // 绑定事件
        this.bindEvents();

        // 更新最高分显示
        this.updateHighScore();
    }

    bindEvents() {
        // 键盘事件
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));

        // 按钮事件
        this.startBtn.addEventListener('click', () => this.start());
        this.restartBtn.addEventListener('click', () => this.restart());
    }

    handleKeyPress(e) {
        // 防止默认滚动行为
        if(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
            e.preventDefault();
        }

        if (this.state !== GAME_STATE.PLAYING && this.state !== GAME_STATE.PAUSED) {
            return;
        }

        // 暂停/继续
        if (e.key === ' ') {
            this.togglePause();
            return;
        }

        // 方向控制 - 防止180度转向
        const keyDirectionMap = {
            'ArrowUp': DIRECTION.UP,
            'ArrowDown': DIRECTION.DOWN,
            'ArrowLeft': DIRECTION.LEFT,
            'ArrowRight': DIRECTION.RIGHT
        };

        const newDirection = keyDirectionMap[e.key];
        if (newDirection) {
            // 检查是否是相反方向
            if (newDirection.x !== -this.direction.x || newDirection.y !== -this.direction.y) {
                this.nextDirection = newDirection;
            }
        }
    }

    start() {
        // 初始化蛇
        this.snake = [
            { x: 5, y: 10 },
            { x: 4, y: 10 },
            { x: 3, y: 10 }
        ];

        this.direction = DIRECTION.RIGHT;
        this.nextDirection = DIRECTION.RIGHT;
        this.score = 0;
        this.speed = CONFIG.INITIAL_SPEED;
        this.updateScore();

        // 生成食物
        this.generateFood();

        // 隐藏开始屏幕
        this.startScreen.classList.add('hidden');

        // 开始游戏
        this.state = GAME_STATE.PLAYING;
        this.lastRenderTime = 0;
        requestAnimationFrame((time) => this.gameLoop(time));
    }

    restart() {
        this.gameOverScreen.classList.add('hidden');
        this.start();
    }

    togglePause() {
        if (this.state === GAME_STATE.PLAYING) {
            this.state = GAME_STATE.PAUSED;
        } else if (this.state === GAME_STATE.PAUSED) {
            this.state = GAME_STATE.PLAYING;
            this.lastRenderTime = 0;
            requestAnimationFrame((time) => this.gameLoop(time));
        }
    }

    gameLoop(currentTime) {
        if (this.state !== GAME_STATE.PLAYING) {
            return;
        }

        const deltaTime = currentTime - this.lastRenderTime;

        if (deltaTime >= this.speed) {
            this.lastRenderTime = currentTime;
            this.update();
            this.render();
        }

        requestAnimationFrame((time) => this.gameLoop(time));
    }

    update() {
        // 更新方向
        this.direction = this.nextDirection;

        // 计算新的头部位置
        const head = this.snake[0];
        const newHead = {
            x: head.x + this.direction.x,
            y: head.y + this.direction.y
        };

        // 检查碰撞
        if (this.checkCollision(newHead)) {
            this.gameOver();
            return;
        }

        // 添加新头部
        this.snake.unshift(newHead);

        // 检查是否吃到食物
        if (newHead.x === this.food.x && newHead.y === this.food.y) {
            this.score += 10;
            this.updateScore();
            this.generateFood();

            // 加速
            if (this.speed > CONFIG.MIN_SPEED) {
                this.speed = Math.max(CONFIG.MIN_SPEED, this.speed - CONFIG.SPEED_INCREASE);
            }

            // 播放吃食物音效（可选）
            this.playEatSound();
        } else {
            // 移除尾部
            this.snake.pop();
        }
    }

    checkCollision(position) {
        // 检查墙壁碰撞
        if (position.x < 0 || position.x >= CONFIG.GRID_WIDTH ||
            position.y < 0 || position.y >= CONFIG.GRID_HEIGHT) {
            return true;
        }

        // 检查自身碰撞
        for (let segment of this.snake) {
            if (segment.x === position.x && segment.y === position.y) {
                return true;
            }
        }

        return false;
    }

    generateFood() {
        do {
            this.food = {
                x: Math.floor(Math.random() * CONFIG.GRID_WIDTH),
                y: Math.floor(Math.random() * CONFIG.GRID_HEIGHT)
            };
        } while (this.isFoodOnSnake());
    }

    isFoodOnSnake() {
        for (let segment of this.snake) {
            if (segment.x === this.food.x && segment.y === this.food.y) {
                return true;
            }
        }
        return false;
    }

    render() {
        // 清空画布
        this.ctx.fillStyle = '#1a1a1a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // 绘制网格（可选）
        this.drawGrid();

        // 绘制食物
        this.drawFood();

        // 绘制蛇
        this.drawSnake();

        // 如果暂停，显示暂停文字
        if (this.state === GAME_STATE.PAUSED) {
            this.drawPausedText();
        }
    }

    drawGrid() {
        this.ctx.strokeStyle = '#2a2a2a';
        this.ctx.lineWidth = 1;

        for (let x = 0; x <= CONFIG.GRID_WIDTH; x++) {
            this.ctx.beginPath();
            this.ctx.moveTo(x * CONFIG.TILE_SIZE, 0);
            this.ctx.lineTo(x * CONFIG.TILE_SIZE, this.canvas.height);
            this.ctx.stroke();
        }

        for (let y = 0; y <= CONFIG.GRID_HEIGHT; y++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y * CONFIG.TILE_SIZE);
            this.ctx.lineTo(this.canvas.width, y * CONFIG.TILE_SIZE);
            this.ctx.stroke();
        }
    }

    drawSnake() {
        this.snake.forEach((segment, index) => {
            const x = segment.x * CONFIG.TILE_SIZE;
            const y = segment.y * CONFIG.TILE_SIZE;

            // 蛇头用不同颜色
            if (index === 0) {
                // 绘制蛇头
                this.ctx.fillStyle = '#2ecc71';
                this.ctx.fillRect(x + 1, y + 1, CONFIG.TILE_SIZE - 2, CONFIG.TILE_SIZE - 2);

                // 添加眼睛
                this.ctx.fillStyle = '#fff';
                const eyeSize = 4;
                const eyeOffset = 6;

                if (this.direction === DIRECTION.RIGHT) {
                    this.ctx.fillRect(x + CONFIG.TILE_SIZE - eyeOffset, y + 4, eyeSize, eyeSize);
                    this.ctx.fillRect(x + CONFIG.TILE_SIZE - eyeOffset, y + CONFIG.TILE_SIZE - 8, eyeSize, eyeSize);
                } else if (this.direction === DIRECTION.LEFT) {
                    this.ctx.fillRect(x + 2, y + 4, eyeSize, eyeSize);
                    this.ctx.fillRect(x + 2, y + CONFIG.TILE_SIZE - 8, eyeSize, eyeSize);
                } else if (this.direction === DIRECTION.UP) {
                    this.ctx.fillRect(x + 4, y + 2, eyeSize, eyeSize);
                    this.ctx.fillRect(x + CONFIG.TILE_SIZE - 8, y + 2, eyeSize, eyeSize);
                } else if (this.direction === DIRECTION.DOWN) {
                    this.ctx.fillRect(x + 4, y + CONFIG.TILE_SIZE - eyeOffset, eyeSize, eyeSize);
                    this.ctx.fillRect(x + CONFIG.TILE_SIZE - 8, y + CONFIG.TILE_SIZE - eyeOffset, eyeSize, eyeSize);
                }
            } else {
                // 绘制蛇身
                this.ctx.fillStyle = '#27ae60';
                this.ctx.fillRect(x + 1, y + 1, CONFIG.TILE_SIZE - 2, CONFIG.TILE_SIZE - 2);

                // 添加鳞片效果
                this.ctx.fillStyle = '#2ecc71';
                this.ctx.fillRect(x + 4, y + 4, CONFIG.TILE_SIZE - 8, CONFIG.TILE_SIZE - 8);
            }

            // 8-bit像素风格边框
            this.ctx.strokeStyle = '#000';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(x + 1, y + 1, CONFIG.TILE_SIZE - 2, CONFIG.TILE_SIZE - 2);
        });
    }

    drawFood() {
        const x = this.food.x * CONFIG.TILE_SIZE;
        const y = this.food.y * CONFIG.TILE_SIZE;

        // 绘制食物（苹果样式）
        this.ctx.fillStyle = '#e74c3c';
        this.ctx.fillRect(x + 2, y + 2, CONFIG.TILE_SIZE - 4, CONFIG.TILE_SIZE - 4);

        // 添加高光
        this.ctx.fillStyle = '#ff6b6b';
        this.ctx.fillRect(x + 4, y + 4, 6, 6);

        // 8-bit像素风格边框
        this.ctx.strokeStyle = '#c0392b';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(x + 2, y + 2, CONFIG.TILE_SIZE - 4, CONFIG.TILE_SIZE - 4);
    }

    drawPausedText() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.fillStyle = '#fff';
        this.ctx.font = '20px "Press Start 2P"';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('PAUSED', this.canvas.width / 2, this.canvas.height / 2);
    }

    updateScore() {
        this.scoreElement.textContent = this.score;

        if (this.score > this.highScore) {
            this.highScore = this.score;
            this.saveHighScore();
            this.updateHighScore();
        }
    }

    updateHighScore() {
        this.highScoreElement.textContent = this.highScore;
    }

    gameOver() {
        this.state = GAME_STATE.GAME_OVER;
        this.finalScoreElement.textContent = this.score;
        this.gameOverScreen.classList.remove('hidden');

        // 播放游戏结束音效（可选）
        this.playGameOverSound();
    }

    loadHighScore() {
        const saved = localStorage.getItem('snakeHighScore');
        return saved ? parseInt(saved, 10) : 0;
    }

    saveHighScore() {
        localStorage.setItem('snakeHighScore', this.highScore.toString());
    }

    playEatSound() {
        // 使用 Web Audio API 创建简单的8-bit音效
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);

            oscillator.frequency.value = 400;
            oscillator.type = 'square';

            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);

            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.1);
        } catch (e) {
            // 音频API不可用时静默失败
        }
    }

    playGameOverSound() {
        // 使用 Web Audio API 创建简单的8-bit音效
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);

            oscillator.frequency.value = 200;
            oscillator.type = 'sawtooth';

            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.3);
        } catch (e) {
            // 音频API不可用时静默失败
        }
    }
}

// 初始化游戏
window.addEventListener('DOMContentLoaded', () => {
    new SnakeGame();
});
