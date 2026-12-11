# Telegram Smart Tracker + Tasks

**Статус:** завершён

## Короткое описание

Трекер привычек и задач, соединённый с Telegram-ботом через API. Записи могут
взаимодействовать как в веб-приложении, так и в Telegram-боте. Данные хранятся
в Google Таблицах.

## Технологии

- Google Apps Script
- Google Sheets
- HTML
- CSS
- JavaScript
- Telegram Bot API
- JSON
- HTTP

## Полученные навыки

- изучил применение и работу с API;
- изучил создание веб-интерфейса с помощью Google Sheets;
- работа с JSON и HTTP-запросами.

## Мой личный вклад

Изменил стиль веб-сайта: добавил светло-синий цвет и поменял плашки.

## Ссылки

- Скриншоты: `smart-tracker.html`
- Код: `projects/04-smart-tracker/source/Code.gs`, `projects/04-smart-tracker/source/Index.html`
- Демо: нет отдельной ссылки (приложение развёрнуто в Google Apps Script)
- Видео: нет

## Скриншоты

- `assets/projects/smart-tracker-web.png` — веб-приложение.
- `assets/projects/smart-tracker-telegram.webp` — Telegram-бот.

## Что можно улучшить

Пока не указано.

## Безопасность

Токен Telegram-бота в коде не хранится: он берётся из свойств скрипта
(`PropertiesService`). Перед публикацией кода проверьте, что в репозиторий не
попали реальные токены и идентификаторы таблиц.
