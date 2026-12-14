
const $ = id => document.getElementById(id);

let result = 0;
let phrase = "";
let active = false;
let started = 0;
let correct = 0;
let total = 0;
let timer;

function random(min, max) {
  return Math.floor(Math.random() *
    (max - min + 1)) + min;
}

function generate() {
  let a = random(2, 20);
  let b = random(2, 20);
  let op = random(0, 3);
  let sign, word;

  switch (op) {
    case 0:
      result = a + b;
      sign = "+";
      word = "плюс";
      break;
    case 1:
      if (a < b) [a, b] = [b, a];
      result = a - b;
      sign = "−";
      word = "минус";
      break;
    case 2:
      result = a * b;
      sign = "×";
      word = "умножить на";
      break;
    case 3:
      result = a;
      a = a * b;
      sign = "÷";
      word = "разделить на";
      break;
  }

  phrase = `${a} ${word} ${b}`;
  $("example").textContent =
    `${a} ${sign} ${b}`;
  $("answer").value = "";
}

function speak() {
  if (!active) return;
  if (!("speechSynthesis" in window)) {
    $("feedback").textContent =
      "Озвучивание недоступно";
    return;
  }

  speechSynthesis.cancel();
  const voice = new SpeechSynthesisUtterance(phrase);
  voice.lang = "ru-RU";
  voice.rate = 0.85;
  speechSynthesis.speak(voice);
}

function check() {
  if (!active || !$("answer").value.trim()) return;

  const answer = Number(
    $("answer").value.replace(",", ".")
  );

  if (!Number.isFinite(answer)) return;

  total++;

  if (answer === result) {
    correct++;
    $("feedback").textContent = "Правильно!";
    $("feedback").style.color = "green";
  } else {
    $("feedback").textContent =
      `Ошибка. Ответ: ${result}`;
    $("feedback").style.color = "red";
  }

  generate();
}

$("start").onclick = function () {
  if (active) {
    active = false;
    clearInterval(timer);
    $("feedback").textContent =
      `Результат: ${correct} из ${total}`;
    $("example").textContent = "Тренировка окончена";
    this.textContent = "Начать";
    return;
  }

  active = true;
  correct = 0;
  total = 0;
  started = Date.now();

  this.textContent = "Завершить";
  $("feedback").textContent = "";
  $("timer").textContent = "00:00";

  timer = setInterval(() => {
    const s = Math.floor(
      (Date.now() - started) / 1000
    );
    $("timer").textContent =
      String(Math.floor(s / 60)).padStart(2, "0")
      + ":" +
      String(s % 60).padStart(2, "0");
  }, 250);

  generate();
};

$("repeat").onclick = speak;
$("submit").onclick = check;

$("answer").addEventListener("keydown", e => {
  if (e.key === "Enter") check();
});
