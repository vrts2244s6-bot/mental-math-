
const $ = id => document.getElementById(id);

// 18 типов арифметических примеров

const groups = [
  {
    name: "Сложение",
    op: "+",
    types: [
      [1, 1, "7 + 8"],
      [2, 2, "37 + 85"],
      [3, 3, "347 + 528"],
      [4, 4, "3457 + 8261"]
    ]
  },
  {
    name: "Вычитание",
    op: "−",
    types: [
      [1, 1, "9 − 4"],
      [2, 2, "83 − 47"],
      [3, 3, "735 − 428"],
      [4, 4, "8352 − 4176"]
    ]
  },
  {
    name: "Деление",
    op: "÷",
    types: [
      [1, 1, "8 ÷ 2"],
      [2, 1, "72 ÷ 8"],
      [3, 1, "432 ÷ 6"],
      [4, 1, "3456 ÷ 8"],
      [4, 2, "1728 ÷ 24"]
    ]
  },
  {
    name: "Умножение",
    op: "×",
    types: [
      [1, 1, "7 × 8"],
      [2, 1, "37 × 6"],
      [3, 1, "347 × 8"],
      [4, 1, "3457 × 6"],
      [2, 2, "37 × 85"]
    ]
  }
];

const types = {};

groups.forEach((g, i) => {
  g.types.forEach((t, j) => {
    types[`${i}:${j}`] = {
      op: g.op,
      a: t[0],
      b: t[1],
      label: t[2]
    };
  });
});

// Локальное хранение данных

function load(key, fallback) {
  try {
    return JSON.parse(
      localStorage.getItem(key)
    ) ?? fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(
      key, JSON.stringify(value)
    );
    return true;
  } catch {
    alert("Не удалось сохранить данные.");
    return false;
  }
}

let collections = load("mathCollections", []);
let history = load("mathHistory", []);
let preferences = load("mathPreferences", {
  duration: 5,
  mode: "visual"
});

let selected = new Set();
let session = null;
let question = null;
let timer = null;
let waiting = false;

// Переключение экранов

const screens = [
  "setupScreen",
  "settingsScreen",
  "sessionScreen",
  "progressScreen",
  "resultScreen"
];

function showScreen(id) {
  screens.forEach(s => {
    $(s).hidden = s !== id;
  });
}

function navigate(id) {
  if (session) {
    alert("Сначала заверши тренировку.");
    return;
  }
  showScreen(id);
}

$("training").onclick = () => {
  refreshCollections();
  navigate("setupScreen");
};

$("settings").onclick = () => {
  renderSaved();
  navigate("settingsScreen");
};

$("progress").onclick = () => {
  renderProgress();
  navigate("progressScreen");
};

// Меню сложности

function updateCount() {
  $("selectedCount").textContent =
    `Выбрано: ${selected.size} из 18`;
}

function renderDifficulty() {
  const menu = $("difficultyMenu");
  menu.replaceChildren();

  groups.forEach((g, i) => {
    const details =
      document.createElement("details");

    const summary =
      document.createElement("summary");

    summary.textContent = g.name;
    details.appendChild(summary);

    g.types.forEach((t, j) => {
      const key = `${i}:${j}`;

      const label =
        document.createElement("label");

      const checkbox =
        document.createElement("input");

      checkbox.type = "checkbox";
      checkbox.checked = selected.has(key);

      checkbox.onchange = () => {
        if (checkbox.checked) {
          selected.add(key);
        } else {
          selected.delete(key);
        }
        updateCount();
      };

      label.append(
        checkbox,
        document.createTextNode(t[2])
      );

      details.appendChild(label);
    });

    menu.appendChild(details);
  });

  updateCount();
}

// Создание и сохранение сборников

$("saveCollection").onclick = () => {
  const name =
    $("collectionName").value.trim();

  if (!name || !selected.size) {
    $("settingsMessage").textContent =
      "Укажи название и выбери примеры.";
    return;
  }

  const existing = collections.find(
    c => c.name === name
  );

  if (existing && !confirm(
    "Обновить существующий сборник?"
  )) return;

  const collection = {
    id: existing?.id ||
      Date.now().toString(),
    name,
    types: [...selected]
  };

  const updated = collections.filter(
    c => c.id !== collection.id
  );

  updated.push(collection);

  if (!save("mathCollections", updated))
    return;

  collections = updated;

  $("settingsMessage").textContent =
    "Сборник сохранён.";

  renderSaved();
  refreshCollections();

  $("collectionSelect").value =
    collection.id;
};

function renderSaved() {
  const list = $("savedCollections");
  list.replaceChildren();

  if (!collections.length) {
    list.textContent = "Нет сборников.";
    return;
  }

  collections.forEach(c => {
    const card =
      document.createElement("div");

    card.className = "collection-card";

    const title =
      document.createElement("strong");

    title.textContent = c.name;

    const description =
      document.createElement("p");

    description.textContent = c.types
      .map(k => types[k]?.label)
      .filter(Boolean)
      .join(" · ");

    const edit =
      document.createElement("button");

    edit.textContent = "Редактировать";

    edit.onclick = () => {
      selected = new Set(c.types);
      $("collectionName").value = c.name;
      renderDifficulty();
      window.scrollTo(0, 0);
    };

    const remove =
      document.createElement("button");

    remove.textContent = "Удалить";

    remove.onclick = () => {
      if (!confirm("Удалить сборник?"))
        return;

      const updated = collections.filter(
        item => item.id !== c.id
      );

      if (!save("mathCollections", updated))
        return;

      collections = updated;
      renderSaved();
      refreshCollections();
    };

    card.append(
      title, description, edit, remove
    );

    list.appendChild(card);
  });
}

function refreshCollections() {
  const select = $("collectionSelect");
  const previous = select.value;

  select.replaceChildren();

  collections.forEach(c => {
    const option =
      document.createElement("option");

    option.value = c.id;
    option.textContent = c.name;
    select.appendChild(option);
  });

  if (collections.some(
    c => c.id === previous
  )) {
    select.value = previous;
  }

  $("start").disabled =
    collections.length === 0;

  $("setupMessage").textContent =
    collections.length
      ? ""
      : "Сначала создай сборник примеров.";
}

// Генерация случайных чисел

function random(min, max) {
  return Math.floor(
    Math.random() * (max - min + 1)
  ) + min;
}

function minDigits(n) {
  return 10 ** (n - 1);
}

function maxDigits(n) {
  return 10 ** n - 1;
}

function numberOfDigits(n) {
  return random(
    minDigits(n), maxDigits(n)
  );
}

function generateQuestion() {
  const keys = session.types;

  const t = types[
    keys[random(0, keys.length - 1)]
  ];

  let a = numberOfDigits(t.a);
  let b = numberOfDigits(t.b);
  let result, word;

  switch (t.op) {
    case "+":
      result = a + b;
      word = "плюс";
      break;

    case "−":
      if (a < b) [a, b] = [b, a];
      result = a - b;
      word = "минус";
      break;

    case "×":
      result = a * b;
      word = "умножить на";
      break;

    case "÷": {
      const min = minDigits(t.a);
      const max = maxDigits(t.a);

      const qMin = Math.max(
        1, Math.ceil(min / b)
      );

      const qMax = Math.floor(max / b);

      result = random(qMin, qMax);
      a = result * b;
      word = "разделить на";
      break;
    }
  }

  return {
    text: `${a} ${t.op} ${b}`,
    phrase: `${a} ${word} ${b}`,
    result
  };
}

// Озвучивание

function stopSpeech() {
  if ("speechSynthesis" in window) {
    speechSynthesis.cancel();
  }
}

function speak() {
  if (!session || !question || waiting)
    return;

  if (!("speechSynthesis" in window)) {
    $("feedback").textContent =
      "Озвучивание недоступно.";
    return;
  }

  stopSpeech();

  const utterance =
    new SpeechSynthesisUtterance(
      question.phrase
    );

  utterance.lang = "ru-RU";
  utterance.rate = 0.85;

  const voices = speechSynthesis.getVoices();

  const russian = voices.find(
    v => v.lang.startsWith("ru") &&
      v.localService
  ) || voices.find(
    v => v.lang.startsWith("ru")
  );

  if (russian) utterance.voice = russian;

  speechSynthesis.speak(utterance);
}

// Следующий пример

function nextQuestion() {
  if (!session) return;

  if (Date.now() >= session.deadline) {
    finishSession();
    return;
  }

  const previous = question?.text;

  question = generateQuestion();

  for (
    let i = 0;
    i < 10 && question.text === previous;
    i++
  ) {
    question = generateQuestion();
  }

  waiting = false;

  $("answer").disabled = false;
  $("submit").disabled = false;
  $("giveUp").disabled = false;
  $("repeat").disabled = false;
  $("nextQuestion").hidden = true;

  $("answer").value = "";

  $("questionNumber").textContent =
    `Пример №${session.questionNumber}`;

  $("example").textContent =
    session.mode === "audio"
      ? "Прослушай пример"
      : question.text;

  if (session.mode !== "visual") {
    speak();
  }
}

// Таймер обратного отсчёта

function formatTime(seconds) {
  seconds = Math.max(
    0, Math.floor(seconds)
  );

  return String(
    Math.floor(seconds / 60)
  ).padStart(2, "0") + ":" +
    String(seconds % 60).padStart(2, "0");
}

function updateTimer() {
  if (!session) return;

  const remaining = Math.max(
    0,
    Math.ceil(
      (session.deadline - Date.now()) / 1000
    )
  );

  $("timer").textContent =
    formatTime(remaining);

  $("timer").style.color =
    remaining === 0 ? "#ff3b30" : "";

  if (remaining === 0) {
    clearInterval(timer);

    $("questionNumber").textContent =
      `Пример №${session.questionNumber}` +
      " · Последний";
  }
}

// Начало тренировки

$("start").onclick = () => {
  const collection = collections.find(
    c => c.id === $("collectionSelect").value
  );

  const minutes = Number(
    $("duration").value
  );

  if (!collection || !collection.types.length)
    return;

  if (
    !Number.isInteger(minutes) ||
    minutes < 1 || minutes > 180
  ) {
    $("setupMessage").textContent =
      "Укажи время от 1 до 180 минут.";
    return;
  }

  const mode = $("mode").value;

  preferences = { duration: minutes, mode };
  save("mathPreferences", preferences);

  const now = Date.now();

  session = {
    collectionId: collection.id,
    name: collection.name,
    types: [...collection.types],
    mode,
    started: now,
    deadline: now + minutes * 60000,
    duration: minutes * 60,
    questionNumber: 1,
    correct: 0,
    wrong: 0,
    giveup: 0,
    attempts: []
  };

  question = null;
  waiting = false;

  $("sessionName").textContent =
    session.name;

  $("attemptHistory").replaceChildren();
  $("feedback").textContent = "";
  $("repeat").hidden = mode === "visual";

  showScreen("sessionScreen");

  updateTimer();

  timer = setInterval(updateTimer, 200);

  nextQuestion();
};

// История попыток

function addAttempt(status, answer) {
  session[status]++;

  session.attempts.push({
    question: question.text,
    answer,
    result: question.result,
    status
  });

  const dot = document.createElement("span");

  dot.className = `dot ${status}`;

  dot.title =
    status === "correct" ? "Правильно" :
    status === "wrong" ? "Неправильно" :
    "Сдаюсь";

  dot.setAttribute("aria-label", dot.title);

  $("attemptHistory").appendChild(dot);

  $("attemptHistory").scrollTop =
    $("attemptHistory").scrollHeight;
}

function feedback(message, style) {
  $("feedback").textContent = message;
  $("feedback").className = style;
}

// Проверка ответа

function checkAnswer() {
  if (!session || !question || waiting)
    return;

  const value = $("answer").value.trim();

  if (!/^\d+$/.test(value)) {
    feedback("Введи целое число.", "error");
    return;
  }

  const answer = Number(value);

  if (!Number.isSafeInteger(answer))
    return;

  if (answer === question.result) {
    addAttempt("correct", answer);
    feedback("Правильно!", "success");

    stopSpeech();

    if (Date.now() >= session.deadline) {
      finishSession();
    } else {
      session.questionNumber++;
      nextQuestion();
    }
  } else {
    addAttempt("wrong", answer);
    feedback("Неправильно. Попробуй ещё.", "error");
    $("answer").value = "";
    $("answer").focus();
  }
}

$("submit").onclick = checkAnswer;

$("answer").addEventListener(
  "keydown", e => {
    if (e.key === "Enter") checkAnswer();
  }
);

$("repeat").onclick = speak;

// Кнопка «Сдаюсь»

$("giveUp").onclick = () => {
  if (!session || !question || waiting)
    return;

  stopSpeech();

  addAttempt("giveup", null);

  waiting = true;

  feedback(
    `${question.text} = ${question.result}`,
    "warning"
  );

  $("answer").disabled = true;
  $("submit").disabled = true;
  $("giveUp").disabled = true;
  $("repeat").disabled = true;

  $("nextQuestion").hidden = false;
};

$("nextQuestion").onclick = () => {
  if (!session || !waiting) return;

  if (Date.now() >= session.deadline) {
    finishSession();
  } else {
    session.questionNumber++;
    $("feedback").textContent = "";
    nextQuestion();
  }
};

// Завершение тренировки

function finishSession() {
  if (!session) return;

  clearInterval(timer);
  stopSpeech();

  const elapsed = Math.floor(
    (Date.now() - session.started) / 1000
  );

  const total =
    session.correct +
    session.wrong +
    session.giveup;

  const record = {
    collectionId: session.collectionId,
    name: session.name,
    date: new Date().toISOString(),
    duration: session.duration,
    elapsed,
    mode: session.mode,
    correct: session.correct,
    wrong: session.wrong,
    giveup: session.giveup,
    total,
    accuracy: total
      ? Math.round(
          session.correct / total * 100
        )
      : 0
  };

  history.unshift(record);
  save("mathHistory", history);

  session = null;
  question = null;
  waiting = false;

  const result = $("sessionResult");

  result.replaceChildren();

  [
    `Сборник: ${record.name}`,
    `Время: ${formatTime(record.elapsed)}`,
    `Правильно: ${record.correct}`,
    `Неправильно: ${record.wrong}`,
    `Сдаюсь: ${record.giveup}`,
    `Всего попыток: ${record.total}`,
    `Точность: ${record.accuracy}%`
  ].forEach(line => {
    const p = document.createElement("div");
    p.textContent = line;
    result.appendChild(p);
  });

  showScreen("resultScreen");
}

$("finish").onclick = () => {
  if (session && confirm(
    "Завершить тренировку?"
  )) {
    finishSession();
  }
};

$("backToTraining").onclick = () => {
  refreshCollections();
  showScreen("setupScreen");
};

// Статистика тренировок

function renderProgress() {
  const filter = $("progressFilter");
  const previous = filter.value;

  filter.replaceChildren();

  const all = document.createElement("option");

  all.value = "";
  all.textContent = "Все сборники";
  filter.appendChild(all);

  const names = [
    ...new Set(history.map(r => r.name))
  ];

  names.forEach(name => {
    const option =
      document.createElement("option");

    option.value = name;
    option.textContent = name;
    filter.appendChild(option);
  });

  if (names.includes(previous)) {
    filter.value = previous;
  }

  renderHistory();
}

function renderHistory() {
  const list = $("progressList");
  const filter = $("progressFilter").value;

  list.replaceChildren();

  const records = history.filter(
    r => !filter || r.name === filter
  );

  if (!records.length) {
    list.textContent =
      "История тренировок пока пуста.";
    return;
  }

  records.forEach(r => {
    const card =
      document.createElement("div");

    card.className = "progress-card";

    const title =
      document.createElement("strong");

    title.textContent = r.name;
    card.appendChild(title);

    const date = new Date(r.date)
      .toLocaleString("ru-RU");

    [
      date,
      `Правильно: ${r.correct}`,
      `Неправильно: ${r.wrong}`,
      `Сдаюсь: ${r.giveup}`,
      `Время: ${formatTime(r.elapsed)}`,
      `Задано: ${formatTime(r.duration)}`,
      `Точность: ${r.accuracy}%`
    ].forEach(line => {
      const p = document.createElement("p");
      p.textContent = line;
      card.appendChild(p);
    });

    list.appendChild(card);
  });
}

$("progressFilter").onchange = renderHistory;

// Первоначальный запуск приложения

$("duration").value = preferences.duration;
$("mode").value = preferences.mode;

renderDifficulty();
renderSaved();
refreshCollections();
showScreen("setupScreen");

// Встроенная цифровая клавиатура

document.querySelectorAll("#keypad [data-key]")
  .forEach(button => {
    button.addEventListener("click", () => {
      if (!session || waiting || $("answer").disabled) return;

      const key = button.dataset.key;
      const answer = $("answer");

      if (key === "delete") {
        answer.value = answer.value.slice(0, -1);
      } else {
        answer.value += key;
      }
    });
  });

// Переключение кнопки «Ответ» / «Далее»

$("submit").onclick = () => {
  if (waiting) {
    $("nextQuestion").click();
  } else {
    checkAnswer();
  }
};

const keypadObserver = new MutationObserver(() => {
  $("submit").textContent = waiting ? "Далее" : "Ответ";
  $("submit").disabled = false;
  $("nextQuestion").style.display = "none";

  document.querySelectorAll("#keypad [data-key]")
    .forEach(button => {
      button.disabled = $("answer").disabled;
    });
});

keypadObserver.observe($("nextQuestion"), {
  attributes: true,
  attributeFilter: ["hidden"]
});

keypadObserver.observe($("answer"), {
  attributes: true,
  attributeFilter: ["disabled"]
});

$("nextQuestion").style.display = "none";
