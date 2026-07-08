// Единая точка входа для бесплатного хостинга: поднимает и веб-сервер
// (Mini App + API), и Telegram-бота в одном процессе.
require("./server");
require("./bot").startBot();
