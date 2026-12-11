const HABITS_SHEET = 'Habits';
const CHECKS_SHEET = 'Checks';
const ALLOWED_CATEGORIES = ['Здоровье', 'Учёба', 'Работа', 'Творчество'];

function setupProject() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  PropertiesService
    .getScriptProperties()
    .setProperty('SPREADSHEET_ID', ss.getId());

  let habits = ss.getSheetByName(HABITS_SHEET);

  if (!habits) {
    habits = ss.insertSheet(HABITS_SHEET);
    habits.appendRow([
      'id',
      'name',
      'active',
      'created_at',
      'category'
    ]);
  } else {
    // Если лист уже есть — проверяем заголовок category
    const headers = habits.getRange(1, 1, 1, habits.getLastColumn()).getValues()[0];
    if (headers.indexOf('category') === -1) {
      habits.getRange(1, 5).setValue('category');
    }
  }

  let checks = ss.getSheetByName(CHECKS_SHEET);

  if (!checks) {
    checks = ss.insertSheet(CHECKS_SHEET);
    checks.appendRow([
      'habit_id',
      'date',
      'done'
    ]);
  }

  return 'Готово';
}

function getDB_() {
  const id = PropertiesService
    .getScriptProperties()
    .getProperty('SPREADSHEET_ID');

  return SpreadsheetApp.openById(id);
}

function today_() {
  const db = getDB_();

  return Utilities.formatDate(
    new Date(),
    db.getSpreadsheetTimeZone(),
    'yyyy-MM-dd'
  );
}
function addHabit(name, category) {
  name = String(name || '').trim();

  if (!name) {
    throw new Error('Введите название');
  }

  category = String(category || '').trim();
  if (category && ALLOWED_CATEGORIES.indexOf(category) === -1) {
    throw new Error('Недопустимая категория. Используйте: ' + ALLOWED_CATEGORIES.join(', '));
  }

  const db = getDB_();
  const sheet = db.getSheetByName(HABITS_SHEET);

  const id = 'H' + Date.now();

  sheet.appendRow([
    id,
    name,
    true,
    new Date(),
    category || ''
  ]);

  return getHabits();
}

function getHabits() {
  const db = getDB_();
  const timezone = db.getSpreadsheetTimeZone();

  const habitsSheet = db.getSheetByName(HABITS_SHEET);
  const checksSheet = db.getSheetByName(CHECKS_SHEET);

  const habitRows = habitsSheet.getDataRange().getValues();
  const checkRows = checksSheet.getDataRange().getValues();

  const date = today_();

  // Какие привычки выполнены сегодня
  const completed = new Set();
  for (let i = 1; i < checkRows.length; i++) {
    if (
      normalizeDate_(checkRows[i][1], timezone) === date &&
      checkRows[i][2] === true
    ) {
      completed.add(String(checkRows[i][0]));
    }
  }

  // Считаем общий XP по всем выполненным записям
  let totalXP = 0;
  for (let i = 1; i < checkRows.length; i++) {
    if (checkRows[i][2] === true) {
      totalXP += 10;
    }
  }

  const level = Math.floor(totalXP / 100) + 1;

  const result = [];

  for (let i = 1; i < habitRows.length; i++) {
    if (habitRows[i][2] !== true) continue;

    const cat = habitRows[i][4] ? String(habitRows[i][4]).trim() : '';

    result.push({
      id: String(habitRows[i][0]),
      name: String(habitRows[i][1]),
      done: completed.has(String(habitRows[i][0])),
      category: cat || 'Без категории'
    });
  }

  // Возвращаем и список привычек, и XP/уровень
  return {
    habits: result,
    xp: totalXP,
    level: level
  };
}

function normalizeDate_(value, timezone) {
  if (value instanceof Date) {
    return Utilities.formatDate(
      value,
      timezone,
      'yyyy-MM-dd'
    );
  }

  return String(value).trim();
}
function clearTodayChecks_(sheet, rows, id, date, timezone) {
  for (let i = rows.length - 1; i >= 1; i--) {
    if (
      String(rows[i][0]) === String(id) &&
      normalizeDate_(rows[i][1], timezone) === date &&
      rows[i][2] === true
    ) {
      sheet.deleteRow(i + 1);
    }
  }
}

function toggleHabit(id) {
  const db = getDB_();
  const timezone = db.getSpreadsheetTimeZone();

  const sheet =
    db.getSheetByName(CHECKS_SHEET);

  const rows =
    sheet.getDataRange().getValues();

  const date = today_();

  for (let i = 1; i < rows.length; i++) {
    if (
      String(rows[i][0]) === String(id) &&
      normalizeDate_(rows[i][1], timezone) === date &&
      rows[i][2] === true
    ) {
      clearTodayChecks_(sheet, rows, id, date, timezone);
      return getHabits();
    }
  }

  sheet.appendRow([
    id,
    date,
    true
  ]);

  return getHabits();
}
function doGet() {
  return HtmlService
    .createHtmlOutputFromFile('Index')
    .setTitle('Smart Tracker');
}
function telegramToken_() {
  return PropertiesService
    .getScriptProperties()
    .getProperty('TELEGRAM_TOKEN');
}

function sendTelegram_(chatId, text) {
  const token = telegramToken_();

  const url =
    `https://api.telegram.org/bot${token}/sendMessage`;

  UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      chat_id: chatId,
      text: text
    })
  });
}
function hasSeenTelegramUpdate_(updateId) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const cache = CacheService.getScriptCache();
    const key = 'telegram_update_' + updateId;
    if (cache.get(key)) return true;
    cache.put(key, '1', 21600);
    return false;
  } finally {
    lock.releaseLock();
  }
}

function doPost(e) {
  try {
    const update =
      JSON.parse(e.postData.contents);

    if (hasSeenTelegramUpdate_(update.update_id)) {
      return HtmlService.createHtmlOutput('ok');
    }

    if (!update.message) {
      return HtmlService
        .createHtmlOutput('ok');
    }

    const chatId =
      update.message.chat.id;

    const text =
      String(update.message.text || '')
        .trim();

          if (text === '/start') {
      sendTelegram_(
        chatId,
        '🔥 Smart Tracker\n\n' +
        '/list — список\n' +
        '/add текст — добавить\n' +
        '/add текст | Категория — добавить с категорией\n' +
        'Категории: Здоровье, Учёба, Работа, Творчество\n' +
        '/done номер — выполнить\n' +
        '/ai — экспорт для AI'
      );
    }

    else if (text === '/list') {
      sendHabitList_(chatId);
    }

        else if (text.startsWith('/add ')) {
      const rest = text.substring(5).trim();
      // Формат: /add Название | Категория   или просто /add Название
      let name = rest;
      let category = '';

      const parts = rest.split('|');
      if (parts.length >= 2) {
        name = parts[0].trim();
        category = parts[1].trim();
      }

      try {
        addHabit(name, category);
        sendTelegram_(
          chatId,
          '✅ Добавлено:\n' + name + (category ? ' [' + category + ']' : '')
        );
      } catch (err) {
        sendTelegram_(chatId, 'Ошибка: ' + err.message);
      }
    }

    else if (text.startsWith('/done ')) {
      const number =
        Number(text.substring(6).trim());

      toggleHabitByNumber_(number);
      sendHabitList_(chatId);
    }

    else if (text === '/ai') {
      sendTelegram_(
        chatId,
        exportForAI()
      );
    }

    else {
      sendTelegram_(
        chatId,
        'Не понимаю команду.\nИспользуйте /start'
      );
    }
  } catch (error) {
    console.error(error.stack || error);
  }

  return HtmlService
    .createHtmlOutput('ok');
}
function sendHabitList_(chatId) {
  const data = getHabits();
  const habits = data.habits;

  if (habits.length === 0) {
    sendTelegram_(chatId, 'Список пока пуст.');
    return;
  }

  let text = '🔥 Сегодня\n';
  text += `Уровень ${data.level} • ${data.xp} XP\n\n`;

  habits.forEach((habit, index) => {
    text +=
      `${habit.done ? '✅' : '⬜'} ` +
      `${index + 1}. ` +
      `${habit.name}` +
      (habit.category && habit.category !== 'Без категории' ? ` [${habit.category}]` : '') +
      `\n`;
  });

  text += '\n/done номер';

  sendTelegram_(chatId, text);
}
function toggleHabitByNumber_(number) {
  const habits = getHabits();

  if (
    !number ||
    number < 1 ||
    number > habits.length
  ) {
    throw new Error('Нет такой привычки');
  }

  const habit =
    habits[number - 1];

  return toggleHabit(habit.id);
}
function checkTelegramWebhook() {
  const token = telegramToken_();
  const response = UrlFetchApp.fetch(
    `https://api.telegram.org/bot${token}/getWebhookInfo`
  );
  const info = JSON.parse(response.getContentText()).result;
  console.log(JSON.stringify({
    url: info.url,
    pending_update_count: info.pending_update_count,
    last_error_date: info.last_error_date || null,
    last_error_message: info.last_error_message || null
  }, null, 2));
}

function setTelegramWebhook() {
  const token =
    telegramToken_();

  const webAppUrl =
    PropertiesService
      .getScriptProperties()
      .getProperty('WEB_APP_URL');

  const url =
    `https://api.telegram.org/bot${token}/setWebhook`;

  const response =
    UrlFetchApp.fetch(url, {
      method: 'post',
      payload: {
        url: webAppUrl,
        max_connections: 1
      }
    });

  console.log(
    response.getContentText()
  );
}
function exportForAI() {

  const db = getDB_();

  const habitsSheet =
    db.getSheetByName(HABITS_SHEET);

  const checksSheet =
    db.getSheetByName(CHECKS_SHEET);

  const habits =
    habitsSheet.getDataRange().getValues();

  const checks =
    checksSheet.getDataRange().getValues();

  const timezone =
    db.getSpreadsheetTimeZone();

  // Сегодня
  const today = new Date();

  // Дата 6 дней назад = период из 7 дней
  const start = new Date();
  start.setDate(start.getDate() - 6);

  const counts = {};

  // Создаём список активных привычек
  for (let i = 1; i < habits.length; i++) {

    if (habits[i][2] !== true) {
      continue;
    }

    const id =
      String(habits[i][0]);

    counts[id] = {
      name: String(habits[i][1]),
      count: 0
    };
  }

  // Считаем выполнения
  for (let i = 1; i < checks.length; i++) {

    if (checks[i][2] !== true) {
      continue;
    }

    const id =
      String(checks[i][0]);

    if (!counts[id]) {
      continue;
    }

    let date = checks[i][1];

    // Google Sheets обычно возвращает дату как Date
    if (!(date instanceof Date)) {
      date = new Date(date);
    }

    if (isNaN(date.getTime())) {
      continue;
    }

    // Проверяем последние 7 дней
    if (
      date >= new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate()
      )
      &&
      date <= new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate(),
        23, 59, 59
      )
    ) {

      counts[id].count++;
    }
  }

  // Формируем prompt
  let text =
    'Проанализируй мои привычки ' +
    'за последние 7 дней.\n\n';

  Object.values(counts)
    .forEach(item => {

      text +=
        `${item.name}: ${item.count}/7\n`;

    });

  text +=
    '\nОтветь кратко:\n' +
    '1. Что получается лучше всего?\n' +
    '2. Где есть проблемы?\n' +
    '3. Какой один небольшой шаг ' +
    'стоит попробовать на следующей неделе?';

  return text;
}
function getBalanceStats() {
  const db = getDB_();
  const habitsSheet = db.getSheetByName(HABITS_SHEET);
  const checksSheet = db.getSheetByName(CHECKS_SHEET);

  const habitRows = habitsSheet.getDataRange().getValues();
  const checkRows = checksSheet.getDataRange().getValues();

  // Создаём словарь: id привычки → категория
  const habitCategory = {};
  for (let i = 1; i < habitRows.length; i++) {
    if (habitRows[i][2] !== true) continue; // только активные
    const id = String(habitRows[i][0]);
    const cat = habitRows[i][4] ? String(habitRows[i][4]).trim() : 'Без категории';
    habitCategory[id] = cat;
  }

  // Считаем количество выполнений по категориям
  const stats = {
    'Здоровье': 0,
    'Учёба': 0,
    'Работа': 0,
    'Творчество': 0
  };

  for (let i = 1; i < checkRows.length; i++) {
    if (checkRows[i][2] !== true) continue;

    const habitId = String(checkRows[i][0]);
    const cat = habitCategory[habitId];

    if (stats.hasOwnProperty(cat)) {
      stats[cat]++;
    }
  }

  // Находим максимальное значение, чтобы нормализовать (от 0 до 100)
  let max = 0;
  Object.values(stats).forEach(v => {
    if (v > max) max = v;
  });

  // Если вообще ничего не выполняли — ставим 1, чтобы не делить на ноль
  if (max === 0) max = 1;

  // Превращаем в проценты (0–100)
  const result = {};
  Object.keys(stats).forEach(cat => {
    result[cat] = Math.round((stats[cat] / max) * 100);
  });

  return result;
}







