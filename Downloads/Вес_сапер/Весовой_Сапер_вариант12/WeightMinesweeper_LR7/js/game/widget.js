
import { WeightMinesweeper } from './core/WeightMinesweeper.js';
import { createInput } from './input.js';
import { Renderer } from './renderer.js';
import { createScenarios } from './scenarios.js';
import { recordResult } from '../hud.js';

const ROWS = 8;
const COLS = 8;
const LIGHT = 8;
const HEAVY = 4;
const TILE = 80;
const MAX_CANVAS_SIZE = 640;
const STEP = 1000 / 60;

class GameWidget {
    constructor() {
        this.canvas = document.querySelector('#game');
        this.input = createInput();

        this.scans = 0;
        this.scanResults = this.emptyResults();
        this.effects = [];
        this.indicator = null;
        this.paused = false;
        this.revealAll = false;
        this.accumulator = 0;
        this.last = performance.now();
        this.cooldown = 0;

        this.currentMap = null;
        this.resultRecorded = false;
        this.tile = TILE;

        this.game = this.newGame();
        this.game.scanResults = this.scanResults;

        this.setupRenderer();

        this.scenarios = createScenarios(this);

        this.bindButtons();

        window.addEventListener('map:selected', event => {
            this.loadMap(event.detail);
        });

        this.updateHud();
        this.render();

        window.addEventListener('keydown', e => this.oneShot(e));

        requestAnimationFrame(t => this.loop(t));
    }

    emptyResults(rows = ROWS, cols = COLS) {
        return Array.from(
            { length: rows },
            () => Array(cols).fill(null)
        );
    }

    newGame() {
        return new WeightMinesweeper({
            rows: ROWS,
            cols: COLS,
            lightMines: LIGHT,
            heavyMines: HEAVY,
            startRow: 0,
            startCol: 0
        });
    }

    setupRenderer() {
        this.tile = Math.min(
            TILE,
            MAX_CANVAS_SIZE / Math.max(
                this.game.rows,
                this.game.cols
            )
        );

        this.canvas.width = Math.round(
            this.game.cols * this.tile
        );

        this.canvas.height = Math.round(
            this.game.rows * this.tile
        );

        this.renderer = new Renderer(
            this.canvas,
            this.game,
            this.tile
        );
    }

    bindButtons() {
        document.querySelectorAll('[data-scenario]').forEach(button => {
            button.addEventListener('click', () => {
                this.scenarios[button.dataset.scenario]?.();
            });
        });
    }

    oneShot(e) {
        const key = e.key.toLowerCase();

        if (key === 'enter' && !e.repeat) {
            e.preventDefault();
            this.performScan();
        } else if (key === 'f' && !e.repeat) {
            this.toggleFlag();
        } else if (key === 'r' && !e.repeat) {
            this.restart();
        } else if (key === ' ' && !e.repeat) {
            this.scenarios.togglePause();
        }
    }

    loop(now) {
        const delta = Math.min(now - this.last, 100);
        this.last = now;

        if (!this.paused && !this.game.gameOver) {
            this.accumulator += delta;

            while (this.accumulator >= STEP) {
                this.step();
                this.accumulator -= STEP;
            }
        }

        this.updateEffects(delta);
        this.render();

        requestAnimationFrame(t => this.loop(t));
    }

    step() {
        if (this.game.gameOver || this.paused) return;

        if (this.cooldown > 0) {
            this.cooldown -= STEP;
            return;
        }

        let moved = false;

        if (this.input.isDown('w')) {
            moved = this.move(-1, 0);
        } else if (this.input.isDown('s')) {
            moved = this.move(1, 0);
        } else if (this.input.isDown('a')) {
            moved = this.move(0, -1);
        } else if (this.input.isDown('d')) {
            moved = this.move(0, 1);
        }

        if (moved) {
            this.cooldown = 115;
        }

        this.updateHud();
    }

    move(dr, dc) {
        if (this.game.gameOver || this.paused) return false;

        const nextRow = this.game.player.row + dr;
        const nextCol = this.game.player.col + dc;

        if (
            nextRow < 0 ||
            nextRow >= this.game.rows ||
            nextCol < 0 ||
            nextCol >= this.game.cols
        ) {
            return false;
        }

        this.game.player = {
            row: nextRow,
            col: nextCol
        };

        this.indicator = { age: 0 };

        this.setMessage('Нажми Enter для сканирования.');

        this.updateHud();

        return true;
    }

    getNeighborWeight(row, col) {
        let totalWeight = 0;

        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;

                const nr = row + dr;
                const nc = col + dc;

                if (
                    nr >= 0 &&
                    nr < this.game.rows &&
                    nc >= 0 &&
                    nc < this.game.cols
                ) {
                    totalWeight += this.game.matrix[nr][nc];
                }
            }
        }

        return totalWeight;
    }

    revealRegion(startRow, startCol) {
        const queue = [
            { row: startRow, col: startCol }
        ];

        let index = 0;

        while (index < queue.length) {
            const current = queue[index++];

            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    if (dr === 0 && dc === 0) continue;

                    const row = current.row + dr;
                    const col = current.col + dc;

                    if (
                        row < 0 ||
                        row >= this.game.rows ||
                        col < 0 ||
                        col >= this.game.cols
                    ) {
                        continue;
                    }

                    if (
                        this.game.matrix[row][col] !== 0 ||
                        this.game.flags[row][col] ||
                        this.game.opened[row][col]
                    ) {
                        continue;
                    }

                    this.game.opened[row][col] = true;

                    const weight = this.getNeighborWeight(row, col);

                    this.scanResults[row][col] = weight;

                    if (weight === 0) {
                        queue.push({ row, col });
                    }
                }
            }
        }
    }

    // Сохраняем результат миссии только один раз.
    saveResult(result) {
        if (this.resultRecorded) return;

        recordResult(result);
        this.resultRecorded = true;

        console.log('Результат миссии сохранён:', result);
    }

    performScan() {
        if (this.paused || this.game.gameOver) return;

        const { row, col } = this.game.player;

        if (this.game.opened[row][col]) {
            this.setMessage('Эта клетка уже открыта.');
            return;
        }

        const mineWeight = this.game.matrix[row][col];

        // Мина срабатывает только после сканирования.
        if (mineWeight === 1 || mineWeight === 3) {
            this.game.gameOver = true;
            this.game.won = false;

            // Записываем взрыв.
            this.saveResult('explosion');

            this.setMessage(
                `Обнаружена мина весом ${mineWeight}. GAME OVER.`
            );

            this.updateStatus();
            this.render();

            return;
        }

        this.game.opened[row][col] = true;

        const weight = this.getNeighborWeight(row, col);

        this.scanResults[row][col] = weight;

        if (weight === 0) {
            this.revealRegion(row, col);
        }

        this.scans++;

        this.effects.push({
            x: (col + 0.5) * this.tile,
            y: (row + 0.5) * this.tile,
            radius: 4,
            max: 105,
            alpha: 1,
            speed: 2.2
        });

        this.indicator = { age: 0 };

        this.setMessage(
            weight === 0
                ? 'Пустая область обнаружена и открыта!'
                : `Сканирование завершено. Вес рядом: ${weight}.`
        );

        this.checkWin();
        this.updateHud();
        this.render();
    }

    toggleFlag() {
        if (this.paused || this.game.gameOver) return;

        const { row, col } = this.game.player;

        const flag = this.game.toggleFlag(row, col);

        this.setMessage(
            flag ? 'Флаг установлен.' : 'Флаг снят.'
        );

        this.updateHud();
        this.render();
    }

    checkWin() {
        let safe = 0;
        let opened = 0;

        for (let row = 0; row < this.game.rows; row++) {
            for (let col = 0; col < this.game.cols; col++) {
                if (this.game.matrix[row][col] === 0) {
                    safe++;

                    if (this.game.opened[row][col]) {
                        opened++;
                    }
                }
            }
        }

        if (safe === opened) {
            this.game.gameOver = true;
            this.game.won = true;

            // Записываем победу.
            this.saveResult('win');

            this.setMessage('Победа!');
            this.updateStatus();
        }
    }

    updateEffects(delta) {
        const scale = delta / STEP;

        for (const effect of this.effects) {
            effect.radius += effect.speed * scale;

            effect.alpha = Math.max(
                0,
                1 - effect.radius / effect.max
            );
        }

        this.effects = this.effects.filter(
            effect => effect.radius < effect.max
        );

        if (this.indicator) {
            this.indicator.age += delta;

            if (this.indicator.age > 900) {
                this.indicator = null;
            }
        }
    }

    loadMap(map) {
        if (
            !map ||
            !Number.isInteger(map.rows) ||
            !Number.isInteger(map.columns) ||
            map.rows < 2 ||
            map.columns < 2 ||
            !Array.isArray(map.mines)
        ) {
            this.setMessage('Ошибка: некорректная карта.');
            return;
        }

        try {
            const mines = map.mines.map(mine => ({
                row: mine.row - 1,
                col: mine.col - 1,
                weight: mine.weight
            }));

            let startRow = 0;
            let startCol = 0;
            let foundStart = false;

            for (let row = 0; row < map.rows; row++) {
                for (let col = 0; col < map.columns; col++) {
                    const containsMine = mines.some(
                        mine => mine.row === row && mine.col === col
                    );

                    if (!containsMine) {
                        startRow = row;
                        startCol = col;
                        foundStart = true;
                        break;
                    }
                }

                if (foundStart) break;
            }

            if (!foundStart) {
                throw new Error(
                    'На карте нет безопасной стартовой клетки.'
                );
            }

            this.game = new WeightMinesweeper({
                rows: map.rows,
                cols: map.columns,
                mines,
                startRow,
                startCol
            });

            this.currentMap = map;

            this.scanResults = this.emptyResults(
                map.rows,
                map.columns
            );

            this.game.scanResults = this.scanResults;

            this.setupRenderer();

            this.scans = 0;
            this.resultRecorded = false;
            this.effects = [];
            this.indicator = null;
            this.paused = false;
            this.revealAll = false;
            this.cooldown = 0;

            this.input.clearAll();

            this.setMessage(
                `Карта «${map.name || 'Без названия'}» загружена!`
            );

            this.updateHud();
            this.render();

        } catch (error) {
            console.error('Ошибка загрузки карты:', error);

            this.setMessage(
                `Не удалось загрузить карту: ${error.message}`
            );
        }
    }

    restart() {
        if (this.currentMap) {
            this.loadMap(this.currentMap);
            return;
        }

        this.game = this.newGame();

        this.scanResults = this.emptyResults();
        this.game.scanResults = this.scanResults;

        this.setupRenderer();

        this.scans = 0;
        this.resultRecorded = false;
        this.effects = [];
        this.indicator = null;
        this.paused = false;
        this.revealAll = false;
        this.cooldown = 0;

        this.input.clearAll();

        this.setMessage('Новая партия!');
        this.updateHud();
        this.render();
    }

    setMessage(message) {
        const element = document.querySelector('#hud-message');

        if (element) {
            element.textContent = message;
        }
    }

    updateStatus() {
        const element = document.querySelector('#game-status');

        if (!element) return;

        element.textContent = this.game.gameOver
            ? (this.game.won ? 'Победа' : 'Game Over')
            : (this.paused ? 'Пауза' : 'Игра');
    }

    updateHud() {
        const { row, col } = this.game.player;
        const counts = this.game.getMineCounts();

        const values = {
            '#hud-row': row + 1,
            '#hud-col': col + 1,
            '#hud-scans': this.scans,
            '#hud-flags': this.game.flags.flat().filter(Boolean).length,
            '#hud-light': counts.light,
            '#hud-heavy': counts.heavy
        };

        for (const [selector, value] of Object.entries(values)) {
            const element = document.querySelector(selector);

            if (element) {
                element.textContent = value;
            }
        }

        this.updateStatus();
    }

    render() {
        this.renderer.render(
            this.effects,
            this.indicator,
            this.revealAll
        );
    }
}

const widget = new GameWidget();

window.WeightMinesweeperWidget = {
    widget,
    scenarios: widget.scenarios
};
