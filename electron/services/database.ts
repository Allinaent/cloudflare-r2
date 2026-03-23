import Store from 'electron-store'

export interface UploadRecord {
  id: number
  name: string
  url: string
  size: number
  uploadTime: number
}

export interface Stats {
  totalFiles: number
  totalSize: number
}

interface StoreSchema {
  records: UploadRecord[]
  nextId: number
}

export class Database {
  private store: Store<StoreSchema>

  constructor(userDataPath: string) {
    this.store = new Store<StoreSchema>({
      name: 'records',
      defaults: {
        records: [],
        nextId: 1
      }
    })
  }

  insertRecord(record: Omit<UploadRecord, 'id'>): void {
    const records = this.store.get('records')
    const nextId = this.store.get('nextId')
    
    records.push({
      id: nextId,
      ...record
    })
    
    this.store.set('records', records)
    this.store.set('nextId', nextId + 1)
  }

  searchRecords(keyword: string): UploadRecord[] {
    const records = this.store.get('records')
    return records
      .filter(r => r.name.toLowerCase().includes(keyword.toLowerCase()))
      .sort((a, b) => b.uploadTime - a.uploadTime)
  }

  getAllRecords(): UploadRecord[] {
    const records = this.store.get('records')
    return records.sort((a, b) => b.uploadTime - a.uploadTime)
  }

  deleteRecord(id: number): void {
    const records = this.store.get('records')
    const filtered = records.filter(r => r.id !== id)
    this.store.set('records', filtered)
  }

  getStats(): Stats {
    const records = this.store.get('records')
    return {
      totalFiles: records.length,
      totalSize: records.reduce((sum, r) => sum + r.size, 0)
    }
  }

  close(): void {
    // electron-store auto-saves, no explicit close needed
  }
}
