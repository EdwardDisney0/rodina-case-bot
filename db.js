const path = require("path");
const Database = require("better-sqlite3");

const db = new Database(path.join(__dirname, "data.sqlite"));
db.pragma("journal_mode = WAL");

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tg_id TEXT UNIQUE NOT NULL,
  username TEXT,
  first_name TEXT,
  balance INTEGER NOT NULL DEFAULT 1000,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS inventory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  case_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  obtained_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);
`);

const START_BALANCE = parseInt(process.env.START_BALANCE || "1000", 10);

function getOrCreateUser(tgId, username, firstName) {
  let user = db.prepare("SELECT * FROM users WHERE tg_id = ?").get(String(tgId));
  if (!user) {
    db.prepare(
      "INSERT INTO users (tg_id, username, first_name, balance) VALUES (?, ?, ?, ?)"
    ).run(String(tgId), username || null, firstName || null, START_BALANCE);
    user = db.prepare("SELECT * FROM users WHERE tg_id = ?").get(String(tgId));
  }
  return user;
}

function getUserByTgId(tgId) {
  return db.prepare("SELECT * FROM users WHERE tg_id = ?").get(String(tgId));
}

function setBalance(tgId, balance) {
  db.prepare("UPDATE users SET balance = ? WHERE tg_id = ?").run(balance, String(tgId));
}

function addBalance(tgId, delta) {
  db.prepare("UPDATE users SET balance = balance + ? WHERE tg_id = ?").run(delta, String(tgId));
  return getUserByTgId(tgId);
}

function addInventoryItem(userId, caseId, itemId) {
  db.prepare(
    "INSERT INTO inventory (user_id, case_id, item_id) VALUES (?, ?, ?)"
  ).run(userId, caseId, itemId);
}

function getInventory(userId) {
  return db
    .prepare(
      "SELECT case_id, item_id, obtained_at FROM inventory WHERE user_id = ? ORDER BY obtained_at DESC"
    )
    .all(userId);
}

module.exports = {
  db,
  getOrCreateUser,
  getUserByTgId,
  setBalance,
  addBalance,
  addInventoryItem,
  getInventory,
};
