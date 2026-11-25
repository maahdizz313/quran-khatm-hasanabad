import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

export type VerseRecord = {
  id: number;
  global_number: number;
  surah_number: number;
  ayah_number: number;
  arabic_text: string;
  translation: string | null;
};

export type AssignedVerseResult = {
  assignment_id: number;
  khatm_id: number;
  khatm_number: number;
  verse_id: number;
  global_number: number;
  surah_number: number;
  ayah_number: number;
  arabic_text: string;
  translation: string | null;
};

const TOTAL_VERSES = 6236;

let dbInstance: DatabaseSync | null = null;
let versesMapCache: Map<number, VerseRecord> | null = null;

function getVersesMap(): Map<number, VerseRecord> {
  if (versesMapCache) return versesMapCache;

  const jsonPath = path.join(process.cwd(), "data", "quran.json");
  const raw = fs.readFileSync(jsonPath, "utf8");
  const list = JSON.parse(raw) as VerseRecord[];

  const map = new Map<number, VerseRecord>();
  for (const item of list) {
    map.set(item.global_number, item);
  }
  versesMapCache = map;
  return map;
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  const dataDir = path.join(process.cwd(), "data");
  const customDbPath = process.env.SQLITE_DB_PATH?.trim();
  const dbPath = customDbPath || path.join(dataDir, "khatm.sqlite");

  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;

    CREATE TABLE IF NOT EXISTS khatms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      khatm_number INTEGER NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      completed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS devices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_hash TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS verse_assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      khatm_id INTEGER NOT NULL,
      device_id INTEGER NOT NULL,
      global_number INTEGER NOT NULL,
      assigned_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(khatm_id, global_number)
    );

    CREATE TABLE IF NOT EXISTS tafsir_cache (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      surah_number INTEGER NOT NULL,
      ayah_number INTEGER NOT NULL,
      mode TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(surah_number, ayah_number, mode)
    );

    CREATE TABLE IF NOT EXISTS verified_tafsir_sources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      surah_number INTEGER NOT NULL,
      ayah_number INTEGER NOT NULL,
      source TEXT NOT NULL,
      raw_text TEXT NOT NULL,
      UNIQUE(surah_number, ayah_number, source)
    );

    CREATE INDEX IF NOT EXISTS idx_assignments_khatm ON verse_assignments(khatm_id);
    CREATE INDEX IF NOT EXISTS idx_assignments_device ON verse_assignments(device_id);
    CREATE INDEX IF NOT EXISTS idx_verified_tafsir ON verified_tafsir_sources(surah_number, ayah_number, source);
  `);

  const activeKhatm = db
    .prepare("SELECT id FROM khatms WHERE status = 'active' LIMIT 1")
    .get();

  if (!activeKhatm) {
    const maxRow = db
      .prepare("SELECT COALESCE(MAX(khatm_number), 0) AS max_num FROM khatms")
      .get() as { max_num: number };
    db.prepare("INSERT INTO khatms (khatm_number, status) VALUES (?, 'active')").run(
      (maxRow?.max_num || 0) + 1
    );
  }

  dbInstance = db;
  return db;
}

export function assignNextVerseLocal(tokenHash: string): AssignedVerseResult {
  const db = getDb();
  const versesMap = getVersesMap();

  db.exec("BEGIN IMMEDIATE");
  try {
    let device = db
      .prepare("SELECT id FROM devices WHERE token_hash = ?")
      .get(tokenHash) as { id: number } | undefined;

    if (!device) {
      const info = db
        .prepare("INSERT INTO devices (token_hash) VALUES (?)")
        .run(tokenHash);
      device = { id: Number(info.lastInsertRowid) };
    }

    let activeKhatm = db
      .prepare("SELECT id, khatm_number FROM khatms WHERE status = 'active' ORDER BY id ASC LIMIT 1")
      .get() as { id: number; khatm_number: number } | undefined;

    if (!activeKhatm) {
      const maxRow = db
        .prepare("SELECT COALESCE(MAX(khatm_number), 0) AS max_num FROM khatms")
        .get() as { max_num: number };
      const nextNum = (maxRow?.max_num || 0) + 1;
      const ins = db
        .prepare("INSERT INTO khatms (khatm_number, status) VALUES (?, 'active')")
        .run(nextNum);
      activeKhatm = { id: Number(ins.lastInsertRowid), khatm_number: nextNum };
    }

    const lastAssigned = db
      .prepare("SELECT COALESCE(MAX(global_number), 0) AS last_num FROM verse_assignments WHERE khatm_id = ?")
      .get(activeKhatm.id) as { last_num: number };

    let nextGlobalNumber = (lastAssigned?.last_num || 0) + 1;

    if (nextGlobalNumber > TOTAL_VERSES) {
      db.prepare(
        "UPDATE khatms SET status = 'completed', completed_at = CURRENT_TIMESTAMP WHERE id = ?"
      ).run(activeKhatm.id);

      const newKhatmNum = activeKhatm.khatm_number + 1;
      const newIns = db
        .prepare("INSERT INTO khatms (khatm_number, status) VALUES (?, 'active')")
        .run(newKhatmNum);

      activeKhatm = { id: Number(newIns.lastInsertRowid), khatm_number: newKhatmNum };
      nextGlobalNumber = 1;
    }

    const assignIns = db
      .prepare(
        "INSERT INTO verse_assignments (khatm_id, device_id, global_number) VALUES (?, ?, ?)"
      )
      .run(activeKhatm.id, device.id, nextGlobalNumber);

    if (nextGlobalNumber === TOTAL_VERSES) {
      db.prepare(
        "UPDATE khatms SET status = 'completed', completed_at = CURRENT_TIMESTAMP WHERE id = ?"
      ).run(activeKhatm.id);

      db.prepare("INSERT INTO khatms (khatm_number, status) VALUES (?, 'active')").run(
        activeKhatm.khatm_number + 1
      );
    }

    db.exec("COMMIT");

    const verse = versesMap.get(nextGlobalNumber);
    if (!verse) {
      throw new Error(`آیه شماره ${nextGlobalNumber} در فایل قرآن یافت نشد.`);
    }

    return {
      assignment_id: Number(assignIns.lastInsertRowid),
      khatm_id: activeKhatm.id,
      khatm_number: activeKhatm.khatm_number,
      verse_id: verse.id,
      global_number: verse.global_number,
      surah_number: verse.surah_number,
      ayah_number: verse.ayah_number,
      arabic_text: verse.arabic_text,
      translation: verse.translation,
    };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function getKhatmStatsLocal(tokenHash: string | null) {
  const db = getDb();

  const activeKhatm = db
    .prepare("SELECT id, khatm_number FROM khatms WHERE status = 'active' ORDER BY id ASC LIMIT 1")
    .get() as { id: number; khatm_number: number } | undefined;

  const completedRow = db
    .prepare("SELECT COUNT(*) AS cnt FROM khatms WHERE status = 'completed'")
    .get() as { cnt: number };

  const currentAssignedRow = activeKhatm
    ? (db
        .prepare("SELECT COUNT(*) AS cnt FROM verse_assignments WHERE khatm_id = ?")
        .get(activeKhatm.id) as { cnt: number })
    : { cnt: 0 };

  let myAssigned = 0;
  if (tokenHash) {
    const device = db
      .prepare("SELECT id FROM devices WHERE token_hash = ?")
      .get(tokenHash) as { id: number } | undefined;

    if (device) {
      const myRow = db
        .prepare("SELECT COUNT(*) AS cnt FROM verse_assignments WHERE device_id = ?")
        .get(device.id) as { cnt: number };
      myAssigned = myRow?.cnt ?? 0;
    }
  }

  return {
    currentKhatmAssigned: currentAssignedRow?.cnt ?? 0,
    myAssigned,
    completedKhatms: completedRow?.cnt ?? 0,
    khatmNumber: activeKhatm?.khatm_number ?? 1,
  };
}

export function getUserHistoryLocal(tokenHash: string, limit = 30): AssignedVerseResult[] {
  const db = getDb();
  const versesMap = getVersesMap();

  const device = db
    .prepare("SELECT id FROM devices WHERE token_hash = ?")
    .get(tokenHash) as { id: number } | undefined;

  if (!device) return [];

  const rows = db
    .prepare(
      `SELECT va.id AS assignment_id, va.khatm_id, k.khatm_number, va.global_number
       FROM verse_assignments va
       JOIN khatms k ON k.id = va.khatm_id
       WHERE va.device_id = ?
       ORDER BY va.id DESC
       LIMIT ?`
    )
    .all(device.id, limit) as Array<{
    assignment_id: number;
    khatm_id: number;
    khatm_number: number;
    global_number: number;
  }>;

  const results: AssignedVerseResult[] = [];
  for (const row of rows.reverse()) {
    const v = versesMap.get(row.global_number);
    if (v) {
      results.push({
        assignment_id: row.assignment_id,
        khatm_id: row.khatm_id,
        khatm_number: row.khatm_number,
        verse_id: v.id,
        global_number: v.global_number,
        surah_number: v.surah_number,
        ayah_number: v.ayah_number,
        arabic_text: v.arabic_text,
        translation: v.translation,
      });
    }
  }
  return results;
}

// ==========================================
// کش هوشمند تفاسیر قرآنی (AI + RAG Cache)
// ==========================================
export function getCachedTafsir(
  surahNumber: number,
  ayahNumber: number,
  mode: string
): string | null {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT content FROM tafsir_cache WHERE surah_number = ? AND ayah_number = ? AND mode = ? LIMIT 1"
    )
    .get(surahNumber, ayahNumber, mode) as { content: string } | undefined;

  return row?.content ?? null;
}

export function saveCachedTafsir(
  surahNumber: number,
  ayahNumber: number,
  mode: string,
  content: string
): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO tafsir_cache (surah_number, ayah_number, mode, content)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(surah_number, ayah_number, mode)
     DO UPDATE SET content = excluded.content, created_at = CURRENT_TIMESTAMP`
  ).run(surahNumber, ayahNumber, mode, content);
}

// ==========================================
// مخزن متن اصلی تفاسیر معتبر (Ground Truth)
// ==========================================
export function getVerifiedTafsirSource(
  surahNumber: number,
  ayahNumber: number,
  source: string
): string | null {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT raw_text FROM verified_tafsir_sources WHERE surah_number = ? AND ayah_number = ? AND source = ? LIMIT 1"
    )
    .get(surahNumber, ayahNumber, source) as { raw_text: string } | undefined;

  return row?.raw_text ?? null;
}

export function getAllVerifiedTafsirSourcesForAyah(
  surahNumber: number,
  ayahNumber: number
): Array<{ source: string; raw_text: string }> {
  const db = getDb();
  return db
    .prepare(
      "SELECT source, raw_text FROM verified_tafsir_sources WHERE surah_number = ? AND ayah_number = ?"
    )
    .all(surahNumber, ayahNumber) as Array<{ source: string; raw_text: string }>;
}