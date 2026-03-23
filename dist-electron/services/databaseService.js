"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRecordByKey = exports.deleteRecord = exports.getRecords = exports.insertRecord = void 0;
const better_sqlite3_1 = __importDefault(require("better-sqlite3"));
const path_1 = __importDefault(require("path"));
const electron_1 = require("electron");
let db = null;
const initDatabase = () => {
    const dbPath = path_1.default.join(electron_1.app.getPath('userData'), 'r2-uploads.db');
    db = new better_sqlite3_1.default(dbPath);
    db.exec(`
    CREATE TABLE IF NOT EXISTS upload_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fileName TEXT NOT NULL,
      url TEXT NOT NULL,
      uploadTime TEXT NOT NULL,
      fileSize INTEGER NOT NULL,
      key TEXT NOT NULL UNIQUE
    )
  `);
    db.exec(`
    CREATE INDEX IF NOT EXISTS idx_fileName ON upload_records(fileName)
  `);
};
const insertRecord = (record) => {
    if (!db)
        initDatabase();
    const stmt = db.prepare(`
    INSERT INTO upload_records (fileName, url, uploadTime, fileSize, key)
    VALUES (@fileName, @url, @uploadTime, @fileSize, @key)
  `);
    const result = stmt.run(record);
    return Number(result.lastInsertRowid);
};
exports.insertRecord = insertRecord;
const getRecords = (keyword) => {
    if (!db)
        initDatabase();
    let sql = 'SELECT * FROM upload_records ORDER BY uploadTime DESC';
    let params = {};
    if (keyword && keyword.trim()) {
        sql = 'SELECT * FROM upload_records WHERE fileName LIKE @keyword ORDER BY uploadTime DESC';
        params = { keyword: `%${keyword}%` };
    }
    const stmt = db.prepare(sql);
    return stmt.all(params);
};
exports.getRecords = getRecords;
const deleteRecord = (id) => {
    if (!db)
        initDatabase();
    const stmt = db.prepare('DELETE FROM upload_records WHERE id = @id');
    stmt.run({ id });
};
exports.deleteRecord = deleteRecord;
const getRecordByKey = (key) => {
    if (!db)
        initDatabase();
    const stmt = db.prepare('SELECT * FROM upload_records WHERE key = @key');
    return stmt.get({ key });
};
exports.getRecordByKey = getRecordByKey;
