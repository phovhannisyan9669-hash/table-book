// Բազայի միացումը․ օգտագործում ենք Node.js-ի ներկառուցված SQLite-ը (առանց ORM-ի)
const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

const dataDir = path.join(__dirname, "..", "data");
const dbFile = process.env.DB_FILE || path.join(dataDir, "tablebook.db");

// data/ թղթապանակը կարող է չլինել թարմ clone-ից հետո
fs.mkdirSync(path.dirname(dbFile), { recursive: true });

const db = new DatabaseSync(dbFile);

// Կատարում ենք սխեման (ստեղծում է աղյուսակները, եթե դեռ չկան)
const schema = fs.readFileSync(path.join(__dirname, "..", "db", "schema.sql"), "utf8");
db.exec(schema);
db.exec("PRAGMA foreign_keys = ON;");

module.exports = db;
