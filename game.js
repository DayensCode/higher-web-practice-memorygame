const DIFFICULTY_SETTINGS = {
  easy: { pairs: 6, attempts: 24, time: 120 },
  medium: { pairs: 8, attempts: 28, time: 180 },
  hard: { pairs: 12, attempts: 36, time: 180 },
};
const MISMATCH_FLIP_DELAY = 900;
const TIMER_DELAY = 1000;
const SECONDS_IN_MINUTE = 60;
const ICONS_ARRAY = ['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🐔'];

// Экран настроек
const settingsScreen = document.getElementById('settings-screen');
const modeSelect = document.getElementById('mode-select');
const difficultySelect = document.getElementById('difficulty-select');
const startButton = document.getElementById('start-button');

// Игровой экран
const gameScreen = document.getElementById('game-screen');
const board = document.getElementById('board');
const cardTemplate = document.getElementById('card-template');
const restartButton = document.getElementById('restart-button');
const menuButton = document.getElementById('menu-button');
const pairsFoundElement = document.getElementById('pairs-found');
const timeDisplayElement = document.getElementById('time-display');
const attemptsDisplayElement = document.getElementById('attempts-display');
const statsBarPairsLine = document.getElementById('stats-bar-pairs-line');
const statsBarTimeLine = document.getElementById('stats-bar-time-line');
const statsBarAttemptsLine = document.getElementById('stats-bar-attempts-line');

// Модальное окно
const resultModal = document.getElementById('result-modal');
const playAgainButton = document.getElementById('play-again-button');
const modalMenuButton = document.getElementById('modal-menu-button');
const modalResultTitle = document.getElementById('modal-result-title');
const modalTotalTimeLine = document.getElementById('modal-total-time-line');
const modalTimeLine = document.getElementById('modal-time-line');
const modalAttemptsLine = document.getElementById('modal-attempts-line');
const modalTotalTimeElement = document.getElementById('modal-total-time');
const modalTimeElement = document.getElementById('modal-time');
const modalAttemptsElement = document.getElementById('modal-attempts');

const openedCards = [];
let gameMode = 'simple';
let matchedPairsCount = 0;
let totalPairsCount = 0;
let remainingTime = 0;
let remainingAttempts = 0;
let elapsedTime = 0;
let elapsedTimerId = null;
let countdownTimerId = null;
let isBoardLocked = false;
let mismatchTimeoutId = null;

function game() {
  startButton.addEventListener('click', startGame);
  restartButton.addEventListener('click', resetGame);
  menuButton.addEventListener('click', showSettingsScreen);
  playAgainButton.addEventListener('click', startGame);
  modalMenuButton.addEventListener('click', showSettingsScreen);
  board.addEventListener('click', handleBoardClick);
}

function showSettingsScreen() {
  elapsedTimerId = clearTimer(elapsedTimerId, 'interval');
  countdownTimerId = clearTimer(countdownTimerId, 'interval');
  settingsScreen.classList.remove('is-hidden');
  gameScreen.classList.add('is-hidden');
  resultModal.classList.add('is-hidden');
}

function showGameScreen() {
  settingsScreen.classList.add('is-hidden');
  gameScreen.classList.remove('is-hidden');
  resultModal.classList.add('is-hidden');
}

function startGame() {
  resetGame();
  showGameScreen();
}

function handleBoardClick(event) {
  const card = event.target.closest('.card');

  if (!card || !board.contains(card)) return;

  handleCardClick(card);
}

function handleCardClick(card) {
  const isCardOpened = card.classList.contains('is-flipped') || card.classList.contains('is-matched');

  if (isBoardLocked || isCardOpened) return;

  startElapsedTimer();
  startCountdownTimer();
  flipCard(card);
  openedCards.push(card);

  if (openedCards.length === 2) checkMatch();
}

function shuffleItems(items) {
  const shuffledItems = [...items];

  for (let index = shuffledItems.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    const currentItem = shuffledItems[index];

    shuffledItems[index] = shuffledItems[randomIndex];
    shuffledItems[randomIndex] = currentItem;
  }

  return shuffledItems;
}

function clearOpenedCards() {
  openedCards.length = 0;
}

function clearTimer(timerId, timerType) {
  if (timerId === null) return null;

  if (timerType === 'interval') {
    window.clearInterval(timerId);
  } else {
    window.clearTimeout(timerId);
  }

  return null;
}

function startElapsedTimer() {
  if (gameMode !== 'simple' || elapsedTimerId !== null) return;

  elapsedTimerId = window.setInterval(() => {
    elapsedTime += 1;
  }, TIMER_DELAY);
}

function startCountdownTimer() {
  if (gameMode !== 'time' || countdownTimerId !== null) return;

  countdownTimerId = window.setInterval(() => {
    remainingTime -= 1;
    updateTimeDisplay();

    if (remainingTime > 0) return;

    endGame(false);
  }, TIMER_DELAY);
}

function updatePairsFound() {
  pairsFoundElement.textContent = `${matchedPairsCount}/${totalPairsCount}`;
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / SECONDS_IN_MINUTE);
  const seconds = totalSeconds % SECONDS_IN_MINUTE;
  const paddedMinutes = String(minutes).padStart(2, '0');
  const paddedSeconds = String(seconds).padStart(2, '0');

  return `${paddedMinutes}:${paddedSeconds}`;
}

function updateStatsVisibility() {
  statsBarPairsLine.classList.toggle('is-hidden', gameMode !== 'simple');
  statsBarTimeLine.classList.toggle('is-hidden', gameMode !== 'time');
  statsBarAttemptsLine.classList.toggle('is-hidden', gameMode !== 'attempts');
}

function createCards() {
  gameMode = modeSelect.value;

  const difficulty = difficultySelect.value;
  const difficultySettings = DIFFICULTY_SETTINGS[difficulty];
  const pairIcons = ICONS_ARRAY.slice(0, difficultySettings.pairs);
  const cardIcons = shuffleItems([...pairIcons, ...pairIcons]);

  totalPairsCount = difficultySettings.pairs;
  matchedPairsCount = 0;
  remainingTime = difficultySettings.time;
  remainingAttempts = difficultySettings.attempts;
  elapsedTime = 0;
  isBoardLocked = false;
  clearOpenedCards();
  updateStatsVisibility();
  updatePairsFound();
  updateTimeDisplay();
  updateAttemptsDisplay();

  board.replaceChildren();

  cardIcons.forEach((icon) => {
    const card = cardTemplate.content.querySelector('.card').cloneNode(true);
    const frontFace = card.querySelector('.card__face--front');

    frontFace.textContent = icon;
    card.dataset.icon = icon;
    board.append(card);
  });
}

function flipCard(card) {
  card.classList.toggle('is-flipped');
}

function spendAttempt() {
  if (gameMode !== 'attempts') return;

  remainingAttempts -= 1;
  updateAttemptsDisplay();
}

function hasAttemptsLeft() {
  return gameMode !== 'attempts' || remainingAttempts > 0;
}

function checkMatch() {
  const [firstCard, secondCard] = openedCards;
  const isMatch = firstCard.dataset.icon === secondCard.dataset.icon;

  spendAttempt();

  if (isMatch) {
    firstCard.classList.add('is-matched');
    secondCard.classList.add('is-matched');
    clearOpenedCards();
    matchedPairsCount += 1;
    updatePairsFound();

    if (matchedPairsCount === totalPairsCount) {
      endGame(true);
      return;
    }

    if (!hasAttemptsLeft()) endGame(false);

    return;
  }

  if (!hasAttemptsLeft()) {
    endGame(false);
    return;
  }

  isBoardLocked = true;
  mismatchTimeoutId = window.setTimeout(() => {
    flipCard(firstCard);
    flipCard(secondCard);
    clearOpenedCards();
    isBoardLocked = false;
    mismatchTimeoutId = null;
  }, MISMATCH_FLIP_DELAY);
}

function updateTimeDisplay() {
  timeDisplayElement.textContent = formatTime(remainingTime);
}

function updateAttemptsDisplay() {
  attemptsDisplayElement.textContent = String(remainingAttempts);
}

function updateModalResult() {
  modalTotalTimeLine.classList.toggle('is-hidden', gameMode !== 'simple');
  modalTimeLine.classList.toggle('is-hidden', gameMode !== 'time');
  modalAttemptsLine.classList.toggle('is-hidden', gameMode !== 'attempts');
  modalTotalTimeElement.textContent = formatTime(elapsedTime);
  modalTimeElement.textContent = formatTime(remainingTime);
  modalAttemptsElement.textContent = String(remainingAttempts);
}

function endGame(isWin, attemptsUsed = 0, gameTime = 0) {
  elapsedTimerId = clearTimer(elapsedTimerId, 'interval');
  countdownTimerId = clearTimer(countdownTimerId, 'interval');
  mismatchTimeoutId = clearTimer(mismatchTimeoutId, 'timeout');
  isBoardLocked = true;
  modalResultTitle.textContent = isWin ? 'Поздравляем! Вы выиграли!' : 'Вы проиграли!';
  updateModalResult();
  resultModal.classList.remove('is-hidden');
}

// Сохранение лучшего результата
function saveBestScore(mode, value, valueType) {}

// Загрузка лучших результатов с использованием шаблонов
function loadBestScores() {}

function resetGame() {
  mismatchTimeoutId = clearTimer(mismatchTimeoutId, 'timeout');
  elapsedTimerId = clearTimer(elapsedTimerId, 'interval');
  countdownTimerId = clearTimer(countdownTimerId, 'interval');
  createCards();
}

document.addEventListener('DOMContentLoaded', () => {
  game();
});
