(function() {
  'use strict';

  // ==================== 常量配置 ====================
  const BOARD_SIZE = 4;
  const INITIAL_TILES_COUNT = 2;
  const TILE_2_PROBABILITY = 0.9;
  const WIN_NUMBER = 2048;
  const ANIMATION_DURATION = 150;
  const STORAGE_KEY_SCORE = '2048-best-score';

  // ==================== 游戏状态 ====================
  const gameState = {
    board: [],
    score: 0,
    bestScore: 0,
    isGameOver: false,
    hasWon: false,
    isMoving: false
  };

  // ==================== 工具函数 ====================
  function storageGet(key, defaultValue) {
    try {
      const value = localStorage.getItem(key);
      return value !== null ? Number(value) : defaultValue;
    } catch (e) {
      console.warn('localStorage不可用:', e);
      return defaultValue;
    }
  }

  function storageSet(key, value) {
    try {
      localStorage.setItem(key, String(value));
    } catch (e) {
      console.warn('localStorage写入失败:', e);
    }
  }

  function createEmptyBoard() {
    return Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(0));
  }

  function getEmptyCells(board) {
    const cells = [];
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        if (board[row][col] === 0) {
          cells.push({ row, col });
        }
      }
    }
    return cells;
  }

  function generateTileValue() {
    return Math.random() < TILE_2_PROBABILITY ? 2 : 4;
  }

  function addRandomTile(board) {
    const emptyCells = getEmptyCells(board);
    if (emptyCells.length === 0) return board;
    const randomCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    board[randomCell.row][randomCell.col] = generateTileValue();
    return board;
  }

  // ==================== 移动合并算法 ====================
  function moveAndMergeLine(line) {
    const filtered = line.filter(val => val !== 0);
    const merged = [];
    let score = 0;
    let i = 0;

    while (i < filtered.length) {
      if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
        const newValue = filtered[i] * 2;
        merged.push(newValue);
        score += newValue;
        i += 2;
      } else {
        merged.push(filtered[i]);
        i += 1;
      }
    }

    while (merged.length < BOARD_SIZE) {
      merged.push(0);
    }

    return { line: merged, score };
  }

  function moveBoard(board, direction) {
    let newBoard = createEmptyBoard();
    let totalScore = 0;
    let moved = false;

    const getLine = (index, direction) => {
      const line = [];
      for (let i = 0; i < BOARD_SIZE; i++) {
        switch (direction) {
          case 'left':
            line.push(board[index][i]);
            break;
          case 'right':
            line.push(board[index][BOARD_SIZE - 1 - i]);
            break;
          case 'up':
            line.push(board[i][index]);
            break;
          case 'down':
            line.push(board[BOARD_SIZE - 1 - i][index]);
            break;
        }
      }
      return line;
    };

    const setLine = (index, direction, line) => {
      for (let i = 0; i < BOARD_SIZE; i++) {
        switch (direction) {
          case 'left':
            newBoard[index][i] = line[i];
            break;
          case 'right':
            newBoard[index][BOARD_SIZE - 1 - i] = line[i];
            break;
          case 'up':
            newBoard[i][index] = line[i];
            break;
          case 'down':
            newBoard[BOARD_SIZE - 1 - i][index] = line[i];
            break;
        }
      }
    };

    for (let i = 0; i < BOARD_SIZE; i++) {
      const line = getLine(i, direction);
      const { line: mergedLine, score } = moveAndMergeLine(line);
      totalScore += score;
      setLine(i, direction, mergedLine);
    }

    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        if (board[row][col] !== newBoard[row][col]) {
          moved = true;
          break;
        }
      }
      if (moved) break;
    }

    return { board: newBoard, score: totalScore, moved };
  }

  // ==================== 胜负判定 ====================
  function checkWin(board) {
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        if (board[row][col] === WIN_NUMBER) {
          return true;
        }
      }
    }
    return false;
  }

  function canMove(board) {
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        if (board[row][col] === 0) return true;
        if (col + 1 < BOARD_SIZE && board[row][col] === board[row][col + 1]) return true;
        if (row + 1 < BOARD_SIZE && board[row][col] === board[row + 1][col]) return true;
      }
    }
    return false;
  }

  // ==================== 渲染函数 ====================
  function renderBoard(board) {
    const gameBoard = document.getElementById('game-board');
    gameBoard.innerHTML = '';

    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        gameBoard.appendChild(cell);

        if (board[row][col] !== 0) {
          const tile = createTile(board[row][col], row, col);
          gameBoard.appendChild(tile);
        }
      }
    }
  }

  function createTile(value, row, col) {
    const tile = document.createElement('div');
    const gap = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--gap'));
    const cellSize = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--cell-size'));

    tile.className = `tile tile-${value <= 2048 ? value : 'super'}`;
    tile.textContent = value;
    tile.style.top = `${gap + row * (cellSize + gap)}px`;
    tile.style.left = `${gap + col * (cellSize + gap)}px`;

    return tile;
  }

  function updateScore(score) {
    document.getElementById('score').textContent = score;
    if (score > gameState.bestScore) {
      gameState.bestScore = score;
      storageSet(STORAGE_KEY_SCORE, gameState.bestScore);
    }
    document.getElementById('best-score').textContent = gameState.bestScore;
  }

  function showWinModal() {
    document.getElementById('win-score').textContent = gameState.score;
    document.getElementById('win-modal').classList.add('active');
  }

  function showLoseModal() {
    document.getElementById('lose-score').textContent = gameState.score;
    document.getElementById('lose-modal').classList.add('active');
  }

  function hideModals() {
    document.getElementById('win-modal').classList.remove('active');
    document.getElementById('lose-modal').classList.remove('active');
  }

  // ==================== 游戏逻辑 ====================
  function executeMove(direction) {
    if (gameState.isMoving || gameState.isGameOver) return;

    const { board: newBoard, score, moved } = moveBoard(gameState.board, direction);

    if (!moved) return;

    gameState.isMoving = true;
    gameState.board = newBoard;
    gameState.score += score;

    addRandomTile(gameState.board);
    renderBoard(gameState.board);
    updateScore(gameState.score);

    setTimeout(() => {
      gameState.isMoving = false;

      if (checkWin(gameState.board) && !gameState.hasWon) {
        gameState.hasWon = true;
        showWinModal();
      } else if (!canMove(gameState.board)) {
        gameState.isGameOver = true;
        showLoseModal();
      }
    }, ANIMATION_DURATION);
  }

  function restartGame() {
    gameState.board = createEmptyBoard();
    gameState.score = 0;
    gameState.isGameOver = false;
    gameState.hasWon = false;
    gameState.isMoving = false;

    for (let i = 0; i < INITIAL_TILES_COUNT; i++) {
      addRandomTile(gameState.board);
    }

    hideModals();
    renderBoard(gameState.board);
    updateScore(gameState.score);
  }

  function initGame() {
    gameState.bestScore = storageGet(STORAGE_KEY_SCORE, 0);
    restartGame();
  }

  // ==================== 事件监听 ====================
  function handleKeyDown(event) {
    const directionMap = {
      ArrowUp: 'up',
      ArrowDown: 'down',
      ArrowLeft: 'left',
      ArrowRight: 'right'
    };

    const direction = directionMap[event.key];
    if (direction) {
      event.preventDefault();
      executeMove(direction);
    }
  }

  function handleTouchStart(event) {
    const touch = event.touches[0];
    gameState.touchStartX = touch.clientX;
    gameState.touchStartY = touch.clientY;
  }

  function handleTouchEnd(event) {
    if (!gameState.touchStartX || !gameState.touchStartY) return;

    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - gameState.touchStartX;
    const deltaY = touch.clientY - gameState.touchStartY;
    const minSwipeDistance = 30;

    if (Math.abs(deltaX) < minSwipeDistance && Math.abs(deltaY) < minSwipeDistance) return;

    let direction;
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      direction = deltaX > 0 ? 'right' : 'left';
    } else {
      direction = deltaY > 0 ? 'down' : 'up';
    }

    executeMove(direction);
    gameState.touchStartX = null;
    gameState.touchStartY = null;
  }

  function bindEvents() {
    document.addEventListener('keydown', handleKeyDown);
    const gameBoard = document.getElementById('game-board');
    gameBoard.addEventListener('touchstart', handleTouchStart, { passive: false });
    gameBoard.addEventListener('touchend', handleTouchEnd, { passive: false });

    document.getElementById('restart-btn').addEventListener('click', restartGame);
    document.getElementById('win-restart-btn').addEventListener('click', restartGame);
    document.getElementById('lose-restart-btn').addEventListener('click', restartGame);
    document.getElementById('continue-btn').addEventListener('click', hideModals);
  }

  // ==================== 启动游戏 ====================
  initGame();
  bindEvents();
})();
