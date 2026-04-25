const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

const MEME_API = "https://meme-api.com/gimme";
const FALLBACK_MEMES = [
  {
    name: "Distracted Boyfriend",
    url: "https://i.imgflip.com/1ur9b0.jpg",
  },
  {
    name: "Drake Hotline Bling",
    url: "https://i.imgflip.com/30b1gx.jpg",
  },
  {
    name: "Two Buttons",
    url: "https://i.imgflip.com/1g8my4.jpg",
  },
];

const board = document.querySelector("#board");
const cells = [...document.querySelectorAll(".cell")];
const message = document.querySelector("#message");
const turnLabel = document.querySelector("#turnLabel");
const playerScore = document.querySelector("#playerScore");
const botScore = document.querySelector("#botScore");
const resetButton = document.querySelector("#resetButton");
const newMemeButton = document.querySelector("#newMemeButton");
const memeImage = document.querySelector("#memeImage");
const emptyMeme = document.querySelector("#emptyMeme");
const memeCaption = document.querySelector("#memeCaption");

let state = Array(9).fill("");
let isLocked = false;
let scores = { player: 0, bot: 0 };
let memeCache = [];

function setMessage(text, tone = "") {
  message.textContent = text;
  message.className = `message ${tone}`.trim();
}

function renderBoard() {
  state.forEach((value, index) => {
    cells[index].textContent = value;
    cells[index].className = `cell ${value.toLowerCase()}`.trim();
    cells[index].disabled = Boolean(value) || isLocked;
    cells[index].setAttribute("aria-label", `${cells[index].getAttribute("aria-label").split(":")[0]}: ${value || "empty"}`);
  });
}

function getWinner(boardState) {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (boardState[a] && boardState[a] === boardState[b] && boardState[a] === boardState[c]) {
      return { mark: boardState[a], line };
    }
  }

  if (boardState.every(Boolean)) {
    return { mark: "draw", line: [] };
  }

  return null;
}

function scoreBoard(result, depth) {
  if (!result) return 0;
  if (result.mark === "O") return 10 - depth;
  if (result.mark === "X") return depth - 10;
  return 0;
}

function minimax(boardState, isBotTurn, depth = 0) {
  const result = getWinner(boardState);
  if (result) {
    return { score: scoreBoard(result, depth), move: null };
  }

  const availableMoves = boardState
    .map((value, index) => (value ? null : index))
    .filter((index) => index !== null);

  let best = {
    score: isBotTurn ? -Infinity : Infinity,
    move: availableMoves[0],
  };

  for (const move of availableMoves) {
    boardState[move] = isBotTurn ? "O" : "X";
    const next = minimax(boardState, !isBotTurn, depth + 1);
    boardState[move] = "";

    if (isBotTurn && next.score > best.score) {
      best = { score: next.score, move };
    }

    if (!isBotTurn && next.score < best.score) {
      best = { score: next.score, move };
    }
  }

  return best;
}

function finishRound(result) {
  isLocked = true;
  turnLabel.textContent = "Done";

  result.line.forEach((index) => cells[index].classList.add("win-cell"));

  if (result.mark === "X") {
    scores.player += 1;
    playerScore.textContent = scores.player;
    setMessage("You win. The bot is pretending this was a warm-up.", "win");
  } else if (result.mark === "O") {
    scores.bot += 1;
    botScore.textContent = scores.bot;
    setMessage("You lost. Summoning a meme as required by law.", "lose");
    showLossMeme();
  } else {
    setMessage("Draw. Nobody gets roasted this time.", "draw");
  }

  renderBoard();
  result.line.forEach((index) => cells[index].classList.add("win-cell"));
}

function botMove() {
  if (isLocked) return;

  turnLabel.textContent = "Bot";
  setMessage("Bot is thinking...");

  window.setTimeout(() => {
    const { move } = minimax([...state], true);
    if (move !== null) {
      state[move] = "O";
    }

    const result = getWinner(state);
    if (result) {
      finishRound(result);
      return;
    }

    turnLabel.textContent = "You";
    setMessage("Your move. Choose carefully.");
    renderBoard();
  }, 320);
}

function playerMove(index) {
  if (state[index] || isLocked) return;

  state[index] = "X";
  renderBoard();

  const result = getWinner(state);
  if (result) {
    finishRound(result);
    return;
  }

  cells.forEach((cell) => {
    cell.disabled = true;
  });
  botMove();
}

async function loadMemes() {
  if (memeCache.length) return memeCache;

  try {
    const response = await fetch(MEME_API);
    if (!response.ok) throw new Error("Meme API request failed");
    const meme = await response.json();
    if (!meme?.url || meme.nsfw || meme.spoiler) {
      throw new Error("Meme API returned an unusable meme");
    }

    memeCache = [meme];
  } catch (error) {
    memeCache = FALLBACK_MEMES;
  }

  return memeCache;
}

async function showLossMeme() {
  memeCaption.textContent = "Loading your defeat meme...";
  emptyMeme.hidden = false;
  emptyMeme.querySelector("span").textContent = "Loading meme...";
  memeImage.hidden = true;

  memeCache = [];
  const memes = await loadMemes();
  const meme = memes[Math.floor(Math.random() * memes.length)];

  memeImage.src = meme.url;
  memeImage.alt = `${meme.title || meme.name} meme`;
  memeCaption.textContent = `${meme.title || meme.name}: accurate and unnecessary.`;
  memeImage.hidden = false;
  emptyMeme.hidden = true;
}

function resetGame() {
  state = Array(9).fill("");
  isLocked = false;
  turnLabel.textContent = "You";
  setMessage("You are X. The bot is O.");
  renderBoard();
}

cells.forEach((cell, index) => {
  cell.addEventListener("click", () => playerMove(index));
});

resetButton.addEventListener("click", resetGame);
newMemeButton.addEventListener("click", showLossMeme);

renderBoard();
