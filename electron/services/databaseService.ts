import Database from 'better-sqlite3'
import path from 'path'
import { app } from 'electron'
import { UploadRecord } from '../types'

let db: Database.Database | null = null

const initDatabase = () => {
  const dbPath = path.join(app.getPath('userData'), 'r2-uploads.db')
  db = new Database(dbPath)
  
  db.exec(`
    CREATE TABLE IF NOT EXISTS upload_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fileName TEXT NOT NULL,
      url TEXT NOT NULL,
      uploadTime TEXT NOT NULL,
      fileSize INTEGER NOT NULL,
      key TEXT NOT NULL UNIQUE
    )
  `)
  
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_fileName ON upload_records(fileName)
  `)
}

export const insertRecord = (record: Omit<UploadRecord, 'id'>): number => {
  if (!db) initDatabase()
  
  const stmt = db!.prepare(`
    INSERT INTO upload_records (fileName, url, uploadTime, fileSize, key)
    VALUES (@fileName, @url, @uploadTime, @fileSize, @key)
  `)
  
  const result = stmt.run(record)
  return Number(result.lastInsertRowid)
}

export const getRecords = (keyword?: string): UploadRecord[] => {
  if (!db) initDatabase()
  
  let sql = 'SELECT * FROM upload_records ORDER BY uploadTime DESC'
  let params: any = {}
  
  if (keyword && keyword.trim()) {
    sql = 'SELECT * FROM upload_records WHERE fileName LIKE @keyword ORDER BY uploadTime DESC'
    params = { keyword: `%${keyword}%` }
  }
  
  const stmt = db!.prepare(sql)
  return stmt.all(params) as UploadRecord[]
}

export const deleteRecord = (id: number): void => {
  if (!db) initDatabase()
  
  const stmt = db!.prepare('DELETE FROM upload_records WHERE id = @id')
  stmt.run({ id })
}

export const getRecordByKey = (key: string): UploadRecord | undefined => {
  if (!db) initDatabase()
  
  const stmt = db!.prepare('SELECT * FROM upload_records WHERE key = @key')
  return stmt.get({ key }) as UploadRecord | undefined
}
