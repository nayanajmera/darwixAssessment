const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'knowledge_base.db');
const db = new sqlite3.Database(dbPath);

function initDB() {
    return new Promise((resolve, reject) => {
        db.run(`
            CREATE TABLE IF NOT EXISTS knowledge_base (
                record_id TEXT PRIMARY KEY,
                title TEXT,
                content TEXT,
                category TEXT,
                source TEXT,
                version TEXT,
                pii BOOLEAN,
                embedding TEXT
            )
        `, (err) => {
            if (err) {
                console.error("Error creating table", err);
                reject(err);
            } else {
                resolve();
            }
        });
    });
}

function insertRecord(record) {
    return new Promise((resolve, reject) => {
        const query = `
            INSERT INTO knowledge_base (record_id, title, content, category, source, version, pii, embedding)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(record_id) DO UPDATE SET
                title=excluded.title,
                content=excluded.content,
                category=excluded.category,
                source=excluded.source,
                version=excluded.version,
                pii=excluded.pii,
                embedding=excluded.embedding
        `;
        db.run(query, [
            record.record_id,
            record.title,
            record.content,
            record.category,
            record.source,
            record.version,
            record.pii,
            JSON.stringify(record.embedding)
        ], function(err) {
            if (err) {
                console.error("Error inserting record", err);
                reject(err);
            } else {
                resolve(this.lastID);
            }
        });
    });
}

function getAllRecords() {
    return new Promise((resolve, reject) => {
        db.all(`SELECT * FROM knowledge_base`, (err, rows) => {
            if (err) {
                reject(err);
            } else {
                resolve(rows.map(row => ({
                    ...row,
                    embedding: JSON.parse(row.embedding)
                })));
            }
        });
    });
}

module.exports = {
    initDB,
    insertRecord,
    getAllRecords
};
