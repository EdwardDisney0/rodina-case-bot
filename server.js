require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");

const { verifyInitData } = require("./verifyTelegram");
const { CASES, getCase, rollItem, RARITY } = require("./data/items");
const {
  getOrCreateUser,
  getUserByTgId,
  addBalance,
  addInventoryItem,
  getInventory,
} = require("./db");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const BOT_TOKEN = process.env.BOT_TOKEN;
const DEV_MODE = !BOT_TOKEN; // без токена работаем в тестовом режиме (браузер, без Telegram)

// Достаём и проверяем пользователя из заголовка Telegram.WebApp.initData
function requireTelegramUser(req, res, next) {
  const initData = req.headers["x-telegram-init-data"];

  if (DEV_MODE) {
    // Тестовый режим: разрешаем открывать webapp прямо в браузере
    req.tgUser = { id: "dev_" + (req.headers["x-dev-id"] || "1"), username: "dev", first_name: "Тест" };
    return next();
  }

  const user = verifyInitData(initData, BOT_TOKEN);
  if (!user) {
    return res.status(401).json({ error: "Не удалось проверить пользователя Telegram" });
  }
  req.tgUser = user;
  next();
}

app.get("/api/profile", requireTelegramUser, (req, res) => {
  const dbUser = getOrCreateUser(req.tgUser.id, req.tgUser.username, req.tgUser.first_name);
  const inventory = getInventory(dbUser.id).map((row) => {
    const c = getCase(row.case_id);
    const item = c?.items.find((i) => i.id === row.item_id);
    return {
      caseId: row.case_id,
      itemId: row.item_id,
      obtainedAt: row.obtained_at,
      item,
    };
  });

  res.json({
    balance: dbUser.balance,
    username: req.tgUser.username || req.tgUser.first_name || "Игрок",
    inventory,
  });
});

app.get("/api/cases", (req, res) => {
  res.json({
    rarity: RARITY,
    cases: CASES.map((c) => ({
      id: c.id,
      name: c.name,
      price: c.price,
      cover: c.cover,
      items: c.items,
    })),
  });
});

app.post("/api/open", requireTelegramUser, (req, res) => {
  const { caseId } = req.body;
  const caseObj = getCase(caseId);
  if (!caseObj) return res.status(404).json({ error: "Кейс не найден" });

  const dbUser = getOrCreateUser(req.tgUser.id, req.tgUser.username, req.tgUser.first_name);
  if (dbUser.balance < caseObj.price) {
    return res.status(400).json({ error: "Недостаточно средств" });
  }

  addBalance(req.tgUser.id, -caseObj.price);
  const wonItem = rollItem(caseObj);
  addInventoryItem(dbUser.id, caseObj.id, wonItem.id);

  const updated = getUserByTgId(req.tgUser.id);

  res.json({
    item: wonItem,
    rarity: RARITY[wonItem.rarity],
    balance: updated.balance,
    // список для анимации рулетки: перемешанные предметы + выигрыш в конце
    reel: buildReel(caseObj, wonItem),
  });
});

// Формирует полосу предметов для прокрутки рулетки (визуал), выигрышный — последний
function buildReel(caseObj, wonItem) {
  const REEL_LENGTH = 40;
  const reel = [];
  for (let i = 0; i < REEL_LENGTH - 1; i++) {
    const random = caseObj.items[Math.floor(Math.random() * caseObj.items.length)];
    reel.push(random);
  }
  reel.push(wonItem);
  return reel;
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Сервер запущен: http://localhost:${PORT}`);
  if (DEV_MODE) {
    console.log("⚠️  DEV_MODE активен (нет BOT_TOKEN) — можно открыть webapp прямо в браузере для теста.");
  }
});
