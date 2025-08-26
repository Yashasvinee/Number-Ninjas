// Rainbow
const canvas = document.getElementById('rainbow');
const ctx = canvas.getContext('2d');
const colors = ['#FF0000', '#FF7F00', '#FFFF00', '#00FF00', '#0000FF', '#4B0082', '#8B00FF'];

function drawRainbow() {
  for (let i = 0; i < colors.length; i++) {
    ctx.beginPath();
    ctx.arc(400, 400, 300 - i * 20, Math.PI, 0, false);
    ctx.lineWidth = 20;
    ctx.strokeStyle = colors[i];
    ctx.stroke();
  }
}
drawRainbow();

// Sounds
const correctSound = document.getElementById('correctSound');
const wrongSound = document.getElementById('wrongSound');
const winSound = document.getElementById('winSound');

// Music
const backgroundMusic = document.getElementById('backgroundMusic');
backgroundMusic.volume = 0.2;

// Screen Transition
document.getElementById('startButton').addEventListener('click', () => {
  document.getElementById('startScreen').style.display = 'none';
  document.getElementById('gameContent').style.display = 'block';
  backgroundMusic.play().catch(console.log);
  showMode('puzzle');
});

let totalAttempts = 0;
let correctAnswers = 0;
function updateProgress() {
  const progress = (correctAnswers / totalAttempts) * 100 || 0;
  document.getElementById('progress').style.width = `${progress}%`;
}

// Mode Switcher
function showMode(mode) {
  document.querySelectorAll('.game-section').forEach(sec => sec.classList.add('hidden'));
  document.getElementById(mode).classList.remove('hidden');
  if (mode === 'puzzle') newQuestion();
  if (mode === 'quiz') nextQuizQuestion();
  if (mode === 'tic-tac-toe') initTicTacToe();
}

// === AI Difficulty Prediction (ML Model) ===
const model = tf.sequential();
model.add(tf.layers.dense({ inputShape: [2], units: 10, activation: 'relu' }));
model.add(tf.layers.dense({ units: 5, activation: 'relu' }));
model.add(tf.layers.dense({ units: 1, activation: 'sigmoid' }));
model.compile({ optimizer: 'adam', loss: 'meanSquaredError' });

let puzzleData = []; // [timeTaken, correct(1)/wrong(0)]
let currentAnswer, startTime;

// Puzzle Mode
function newQuestion() {
  const diff = predictDifficulty(); // 1-10 scale
  document.getElementById('difficulty').textContent = `Difficulty: ${diff}`;
  const operations = ['+', '-', '*'];
  const op = operations[Math.floor(Math.random() * operations.length)];
  let num1 = Math.floor(Math.random() * (diff * 2)) + 1;
  let num2 = Math.floor(Math.random() * (diff * 2)) + 1;

  if (op === '-') num2 = Math.min(num2, num1); // Ensure non-negative result
  currentAnswer = eval(`${num1} ${op} ${num2}`);
  if (op === '-') currentAnswer = num1 - num2;
  if (op === '*') currentAnswer = num1 * num2;

  document.getElementById('question').textContent = `What is ${num1} ${op} ${num2}?`;
  document.getElementById('answer').value = '';
  document.getElementById('result').textContent = '';
  startTime = Date.now();
}

function checkAnswer() {
  const userAnswer = parseInt(document.getElementById('answer').value);
  const timeTaken = (Date.now() - startTime) / 1000;
  const result = document.getElementById('result');
  const isCorrect = userAnswer === currentAnswer;

  totalAttempts++;
  if (isCorrect) {
    correctAnswers++;
    correctSound.play();
    result.textContent = 'Correct!';
    result.classList.add('correct');
  } else {
    wrongSound.play();
    result.textContent = 'Wrong! Try again.';
    result.classList.add('wrong');
  }

  updateProgress();
  puzzleData.push([timeTaken, isCorrect ? 1 : 0]);
  trainModel();

  setTimeout(() => result.classList.remove('correct', 'wrong'), 1000);
}

// Train AI model
async function trainModel() {
  if (puzzleData.length < 3) return;
  const xs = tf.tensor2d(puzzleData.map(d => [d[0], d[1]]));
  const ys = tf.tensor2d(puzzleData.map(d => [Math.max(1, Math.min(10, d[0] * (1 - d[1]) + 1)) / 10]));
  await model.fit(xs, ys, { epochs: 10, batchSize: 4 });
  xs.dispose();
  ys.dispose();
}

function predictDifficulty() {
  if (puzzleData.length < 3) return 5;
  const input = tf.tensor2d([[puzzleData[puzzleData.length - 1][0], puzzleData[puzzleData.length - 1][1]]]);
  const output = model.predict(input);
  const val = Math.round(output.dataSync()[0] * 10);
  input.dispose();
  output.dispose();
  return Math.max(1, Math.min(10, val));
}

// === Quiz Mode ===
const quizQuestions = [
  { question: "If a pizza is cut into 8 equal slices and you eat 2, how many are left?", options: [4, 6, 8, 2], answer: 6 },
  { question: "A dragon has 3 heads. If each head breathes 5 fireballs, how many fireballs in total?", options: [10, 12, 15, 18], answer: 15 },
  { question: "You have 12 candies and give 3 to your friend. How many do you have now?", options: [9, 10, 8, 12], answer: 9 },
  { question: "A wizard casts 4 spells per hour. How many spells in 3 hours?", options: [10, 12, 14, 16], answer: 12 }
];
let currentQuizIndex = -1;

function nextQuizQuestion() {
  currentQuizIndex = (currentQuizIndex + 1) % quizQuestions.length;
  const q = quizQuestions[currentQuizIndex];
  document.getElementById('quiz-question').textContent = q.question;
  const optionsDiv = document.getElementById('quiz-options');
  optionsDiv.innerHTML = '';
  q.options.forEach(opt => {
    const btn = document.createElement('button');
    btn.textContent = opt;
    btn.onclick = () => checkQuizAnswer(opt, q.answer);
    optionsDiv.appendChild(btn);
  });
  document.getElementById('quiz-result').textContent = '';
}

function checkQuizAnswer(selected, correct) {
  const result = document.getElementById('quiz-result');
  totalAttempts++;
  if (selected === correct) {
    correctAnswers++;
    correctSound.play();
    result.textContent = 'Correct!';
    result.classList.add('correct');
  } else {
    wrongSound.play();
    result.textContent = 'Wrong! Try again.';
    result.classList.add('wrong');
  }
  updateProgress();
  setTimeout(() => result.classList.remove('correct', 'wrong'), 1000);
}

// === Tic Tac Toe ===
let board = ['', '', '', '', '', '', '', '', ''];
let gameActive = true;

function initTicTacToe() {
  const grid = document.getElementById('tic-tac-toe-grid');
  grid.innerHTML = '';
  board = ['', '', '', '', '', '', '', '', ''];
  gameActive = true;
  document.getElementById('ttt-result').textContent = '';
  for (let i = 0; i < 9; i++) {
    const cell = document.createElement('div');
    cell.classList.add('cell');
    cell.addEventListener('click', () => handlePlayerMove(i));
    grid.appendChild(cell);
  }
}

function handlePlayerMove(index) {
  if (board[index] || !gameActive) return;
  board[index] = 'X';
  updateCell(index, 'X');
  totalAttempts++;
  if (checkWin('X')) {
    document.getElementById('ttt-result').textContent = 'You Win!';
    gameActive = false;
    correctAnswers++;
    winSound.play();
  } else if (board.every(cell => cell)) {
    document.getElementById('ttt-result').textContent = "It's a Tie!";
    gameActive = false;
  } else {
    setTimeout(aiMove, 300);
  }
  updateProgress();
}

function aiMove() {
  if (!gameActive) return;
  const bestMove = minimax(board, 'O').index;
  board[bestMove] = 'O';
  updateCell(bestMove, 'O');
  totalAttempts++;
  if (checkWin('O')) {
    document.getElementById('ttt-result').textContent = 'AI Wins!';
    gameActive = false;
    winSound.play();
  } else if (board.every(cell => cell)) {
    document.getElementById('ttt-result').textContent = "It's a Tie!";
    gameActive = false;
  }
  updateProgress();
}

function minimax(newBoard, player) {
  const availSpots = newBoard.map((v, i) => v === '' ? i : null).filter(i => i !== null);
  if (checkWin('X', newBoard)) return { score: -10 };
  if (checkWin('O', newBoard)) return { score: 10 };
  if (availSpots.length === 0) return { score: 0 };

  const moves = [];
  for (let i = 0; i < availSpots.length; i++) {
    const move = {};
    move.index = availSpots[i];
    newBoard[availSpots[i]] = player;
    if (player === 'O') {
      move.score = minimax(newBoard, 'X').score;
    } else {
      move.score = minimax(newBoard, 'O').score;
    }
    newBoard[availSpots[i]] = '';
    moves.push(move);
  }

  let bestMove;
  if (player === 'O') {
    let bestScore = -Infinity;
    for (let i = 0; i < moves.length; i++) {
      if (moves[i].score > bestScore) {
        bestScore = moves[i].score;
        bestMove = i;
      }
    }
  } else {
    let bestScore = Infinity;
    for (let i = 0; i < moves.length; i++) {
      if (moves[i].score < bestScore) {
        bestScore = moves[i].score;
        bestMove = i;
      }
    }
  }
  return moves[bestMove];
}

function updateCell(index, symbol) {
  const cell = document.getElementById('tic-tac-toe-grid').children[index];
  cell.textContent = symbol;
  cell.classList.add(symbol === 'X' ? 'x' : 'o');
}

function checkWin(player, boardToCheck = board) {
  const wins = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];
  return wins.some(line => line.every(i => boardToCheck[i] === player));
}

function resetTicTacToe() {
  initTicTacToe();
}