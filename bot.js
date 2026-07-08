require("dotenv").config();
const { Telegraf, Markup } = require("telegraf");

function startBot() {
  const BOT_TOKEN = process.env.BOT_TOKEN;
  const WEBAPP_URL = process.env.WEBAPP_URL;

  if (!BOT_TOKEN || !WEBAPP_URL) {
    console.warn("⚠️  BOT_TOKEN или WEBAPP_URL не заданы — бот НЕ запущен (работает только веб-сервер).");
    return null;
  }

  const bot = new Telegraf(BOT_TOKEN);

  bot.start((ctx) => {
    ctx.reply(
      `Привет, ${ctx.from.first_name}! 👋\n\nДобро пожаловать в кейсы Rodina RP.\nОткрывай кейсы, собирай скины, тачки и аксессуары в свой профиль.`,
      Markup.inlineKeyboard([
        Markup.button.webApp("🎰 Открыть кейсы", WEBAPP_URL),
      ])
    );
  });

  bot.command("cases", (ctx) => {
    ctx.reply(
      "Жми кнопку, чтобы открыть кейсы:",
      Markup.inlineKeyboard([Markup.button.webApp("🎰 Открыть кейсы", WEBAPP_URL)])
    );
  });

  bot.launch();
  console.log("🤖 Бот запущен (polling)");

  process.once("SIGINT", () => bot.stop("SIGINT"));
  process.once("SIGTERM", () => bot.stop("SIGTERM"));

  return bot;
}

// Если файл запущен напрямую (npm run bot) — стартуем сразу
if (require.main === module) {
  startBot();
}

module.exports = { startBot };
