import { Surreal } from 'surrealdb';
import { createNodeEngines } from '@surrealdb/node';
import path from 'path';
import fsSync from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, 'surreal_secure_data');
if (!fsSync.existsSync(dbPath)) {
  fsSync.mkdirSync(dbPath, { recursive: true });
}

export const db = new Surreal({
  engines: createNodeEngines()
});

export async function initSecureDB() {
  console.log('[SurrealDB] Memulai koneksi ke: rocksdb://./server/db/surreal_secure_data');
  try {
    await db.connect(`rocksdb://./server/db/surreal_secure_data`);
    await db.use({ namespace: 'production', database: 'prism' });

    // SCHEMAFULL Definitions
    await db.query(`
      DEFINE TABLE users SCHEMAFULL;
      DEFINE FIELD username ON users TYPE string;
      DEFINE FIELD email ON users TYPE string;
      DEFINE FIELD password ON users TYPE string;
      DEFINE FIELD role ON users TYPE string;
      DEFINE FIELD createdAt ON users TYPE datetime DEFAULT time::now();
      DEFINE FIELD avatar ON users TYPE option<string>;
      DEFINE FIELD followedCollections ON users TYPE option<array<string>>;
      DEFINE FIELD accessibleFolders ON users TYPE option<array<string>>;
      DEFINE FIELD watchLater ON users TYPE option<array<string>>;
      
      DEFINE TABLE folder SCHEMAFULL;
      DEFINE FIELD name ON folder TYPE string;
      DEFINE FIELD description ON folder TYPE option<string>;
      DEFINE FIELD profileImageUrl ON folder TYPE option<string>;
      DEFINE FIELD bannerImageUrl ON folder TYPE option<string>;
      DEFINE FIELD createdAt ON folder TYPE datetime DEFAULT time::now();
      
      DEFINE TABLE collection SCHEMAFULL;
      DEFINE FIELD folderId ON collection TYPE string;
      DEFINE FIELD name ON collection TYPE string;
      DEFINE FIELD description ON collection TYPE option<string>;
      DEFINE FIELD profileImageUrl ON collection TYPE option<string>;
      DEFINE FIELD bannerImageUrl ON collection TYPE option<string>;
      DEFINE FIELD createdAt ON collection TYPE datetime DEFAULT time::now();
      
      DEFINE TABLE season SCHEMAFULL;
      DEFINE FIELD collectionId ON season TYPE string;
      DEFINE FIELD name ON season TYPE string;
      DEFINE FIELD createdAt ON season TYPE datetime DEFAULT time::now();
      
      DEFINE TABLE video SCHEMAFULL;
      DEFINE FIELD collectionId ON video TYPE string;
      DEFINE FIELD seasonId ON video TYPE option<string>;
      DEFINE FIELD title ON video TYPE string;
      DEFINE FIELD description ON video TYPE option<string>;
      DEFINE FIELD filename ON video TYPE string;
      DEFINE FIELD duration ON video TYPE option<string>;
      DEFINE FIELD fileSize ON video TYPE option<number>;
      DEFINE FIELD size ON video TYPE option<number>;
      DEFINE FIELD thumbnailUrl ON video TYPE option<string>;
      DEFINE FIELD subtitleUrl ON video TYPE option<string>;
      DEFINE FIELD subtitles ON video TYPE option<array<string>>;
      DEFINE FIELD viewCount ON video TYPE number DEFAULT 0;
      DEFINE FIELD status ON video TYPE string DEFAULT 'ready';
      DEFINE FIELD error ON video TYPE option<string>;
      DEFINE FIELD md5 ON video TYPE option<string>;
      DEFINE FIELD type ON video TYPE option<string>;
      DEFINE FIELD createdAt ON video TYPE datetime DEFAULT time::now();
      
      DEFINE TABLE watch_history SCHEMAFULL;
      DEFINE FIELD userId ON watch_history TYPE string;
      DEFINE FIELD videoId ON watch_history TYPE string;
      DEFINE FIELD progress ON watch_history TYPE number;
      DEFINE FIELD lastWatched ON watch_history TYPE datetime DEFAULT time::now();
    `);
    console.log('🔒 SurrealDB Secure Mode Aktif');
  } catch (err: any) {
    console.error('[SurrealDB Error]', err);
    if (err && err.message && err.message.includes("already exists")) { console.log("🔒 SurrealDB Secure Mode Aktif (Schema exists)"); } else { throw err; }
  }
}

// ─── NE-DB COMPATIBILITY LAYER (ADAPTER) ──────────────────────────────────
// This cleans up old NeDB dependencies while keeping existing routes working!

class SurrealAdapter {
  constructor(public table: string) {}

  private mapId(doc: any) {
    if (!doc) return doc;
    if (doc.id) {
      doc._id = String(doc.id);
    }
    return doc;
  }

  /**
   * Extract the _id from a query if it's the only condition or a primary lookup.
   * Returns the full record ID string (e.g. "folder:abc123") or null.
   */
  private extractRecordId(query: any): string | null {
    if (!query || !query._id) return null;
    if (typeof query._id === 'object') return null; // e.g. { $in: [...] }
    const val = String(query._id);
    // Already a full record ID like "folder:abc123"
    if (val.includes(':')) return val;
    // Just the random part, prepend table name
    return `${this.table}:${val}`;
  }

  /**
   * Build a WHERE clause for non-_id queries.
   * Handles: simple equality, $in, $exists, $ne
   */
  private buildWhere(query: any) {
    if (!query || Object.keys(query).length === 0) return { sql: '', vars: {} };
    const conditions: string[] = [];
    const vars: any = {};
    let varIdx = 0;

    for (const [key, value] of Object.entries(query)) {
      // Map _id to id for SurrealDB queries
      const dbKey = key === '_id' ? 'id' : key;
      // Skip simple _id since extractRecordId handles it for direct record access
      if (key === '_id' && typeof value !== 'object') continue;

      if (typeof value === 'object' && value !== null) {
        const obj = value as any;
        if ('$in' in obj) {
          const vName = `v${varIdx++}`;
          conditions.push(`${dbKey} IN $${vName}`);
          vars[vName] = obj.$in;
        } else if ('$exists' in obj) {
          if (obj.$exists === false || obj.$exists === 'false') {
            // Field does not exist or is NONE/null
            conditions.push(`(${dbKey} IS NONE OR ${dbKey} IS NULL)`);
          } else {
            conditions.push(`(${dbKey} IS NOT NONE AND ${dbKey} IS NOT NULL)`);
          }
        } else if ('$ne' in obj) {
          const vName = `v${varIdx++}`;
          conditions.push(`${dbKey} != $${vName}`);
          vars[vName] = obj.$ne;
        }
      } else {
        const vName = `v${varIdx++}`;
        conditions.push(`${dbKey} = $${vName}`);
        vars[vName] = value;
      }
    }
    return { sql: conditions.join(' AND '), vars };
  }

  find(query: any): any {
    // If querying by _id, use direct record access
    const recordId = this.extractRecordId(query);
    
    let promise: Promise<any[]>;
    
    if (recordId && Object.keys(query).length === 1) {
      // Direct record lookup
      promise = db.query(`SELECT * FROM ${recordId}`).then(result => {
        const records = Array.isArray(result[0]) ? result[0] : (result[0] ? [result[0]] : []);
        return records.map(this.mapId.bind(this));
      });
    } else {
      // Build WHERE clause (skip _id, it's handled above)
      const nonIdQuery = { ...query };
      delete nonIdQuery._id;
      const { sql, vars } = this.buildWhere(nonIdQuery);
      
      let fullSql = `SELECT * FROM ${this.table}`;
      if (recordId) {
        // Has both _id and other conditions — use record access with additional WHERE
        fullSql = `SELECT * FROM ${recordId}`;
        if (sql) fullSql += ` WHERE ${sql}`;
      } else if (sql) {
        fullSql += ` WHERE ${sql}`;
      }
      
      promise = db.query(fullSql, vars).then(result => {
        const records = Array.isArray(result[0]) ? result[0] : [];
        return records.map(this.mapId.bind(this));
      });
    }

    // Return a thenable with .sort() support
    const proxy = {
      sort: (sortObj: any) => {
        return promise.then((docs: any[]) => {
          const key = Object.keys(sortObj)[0];
          const dir = sortObj[key];
          return docs.sort((a, b) => {
            if (a[key] < b[key]) return dir === 1 ? -1 : 1;
            if (a[key] > b[key]) return dir === 1 ? 1 : -1;
            return 0;
          });
        });
      },
      then: (resolve: any, reject: any) => promise.then(resolve, reject),
      catch: (reject: any) => promise.catch(reject),
    };
    return proxy;
  }

  async findOne(query: any): Promise<any> {
    const recordId = this.extractRecordId(query);
    
    if (recordId && Object.keys(query).length === 1) {
      // Direct record access — most common case for findOne by _id
      const result = await db.query(`SELECT * FROM ${recordId}`);
      const records = Array.isArray(result[0]) ? result[0] : (result[0] ? [result[0]] : []);
      return records.length > 0 ? this.mapId(records[0]) : null;
    }
    
    // Build WHERE for non-_id fields
    const nonIdQuery = { ...query };
    delete nonIdQuery._id;
    const { sql, vars } = this.buildWhere(nonIdQuery);
    
    let fullSql: string;
    if (recordId) {
      fullSql = `SELECT * FROM ${recordId}`;
      if (sql) fullSql += ` WHERE ${sql}`;
    } else {
      fullSql = `SELECT * FROM ${this.table}`;
      if (sql) fullSql += ` WHERE ${sql}`;
    }
    fullSql += ' LIMIT 1';
    
    const result = await db.query(fullSql, vars);
    const records = Array.isArray(result[0]) ? result[0] : [];
    return records.length > 0 ? this.mapId(records[0]) : null;
  }

  async insert(doc: any): Promise<any> {
    const result = await db.query(`CREATE ${this.table} CONTENT $doc`, { doc });
    const records = Array.isArray(result[0]) ? result[0] : (result[0] ? [result[0]] : []);
    return this.mapId(records[0]);
  }

  async update(query: any, updateOp: any, options?: any): Promise<number> {
    const recordId = this.extractRecordId(query);
    const nonIdQuery = { ...query };
    delete nonIdQuery._id;
    const { sql, vars } = this.buildWhere(nonIdQuery);
    
    // Build the target (either specific record or table with WHERE)
    let target: string;
    let whereClause = '';
    if (recordId && !sql) {
      target = recordId;
    } else if (recordId && sql) {
      target = recordId;
      whereClause = `WHERE ${sql}`;
    } else {
      target = this.table;
      whereClause = sql ? `WHERE ${sql}` : '';
    }

    let result: any;

    // Handle $inc operator
    if (updateOp.$inc) {
      for (const [k, v] of Object.entries(updateOp.$inc)) {
        result = await db.query(`UPDATE ${target} SET ${k} += ${v} ${whereClause}`, vars);
      }
    }
    
    // Handle $addToSet / $push operator
    if (updateOp.$addToSet || updateOp.$push) {
      const op = updateOp.$addToSet || updateOp.$push;
      for (const [field, value] of Object.entries(op)) {
        const pushVar = 'pushVal';
        if (updateOp.$addToSet) {
          result = await db.query(
            `UPDATE ${target} SET ${field} = array::distinct(array::concat(${field} OR [], [$${pushVar}])) ${whereClause}`,
            { ...vars, [pushVar]: value }
          );
        } else {
          result = await db.query(
            `UPDATE ${target} SET ${field} = array::concat(${field} OR [], [$${pushVar}]) ${whereClause}`,
            { ...vars, [pushVar]: value }
          );
        }
      }
    }
    
    // Handle $pull operator (remove value from array)
    if (updateOp.$pull) {
      for (const [field, value] of Object.entries(updateOp.$pull)) {
        const pullVar = 'pullVal';
        result = await db.query(
          `UPDATE ${target} SET ${field} = (${field} OR []) - [$${pullVar}] ${whereClause}`,
          { ...vars, [pullVar]: value }
        );
      }
    }
    
    // Handle $set operator (merge fields)
    if (updateOp.$set) {
      const mergeData = updateOp.$set;
      result = await db.query(
        `UPDATE ${target} MERGE $mergeData ${whereClause}`,
        { ...vars, mergeData }
      );
    }
    
    // Handle direct merge (no operator, just data — backwards compat)
    if (!updateOp.$set && !updateOp.$inc && !updateOp.$pull && !updateOp.$addToSet && !updateOp.$push) {
      result = await db.query(
        `UPDATE ${target} MERGE $mergeData ${whereClause}`,
        { ...vars, mergeData: updateOp }
      );
    }

    if (!result) return 0;
    const records = Array.isArray(result[0]) ? result[0] : (result[0] ? [result[0]] : []);
    return records.length;
  }

  async remove(query: any, options?: any): Promise<number> {
    const recordId = this.extractRecordId(query);
    const nonIdQuery = { ...query };
    delete nonIdQuery._id;
    const { sql, vars } = this.buildWhere(nonIdQuery);
    
    let fullSql: string;
    if (recordId && !sql) {
      fullSql = `DELETE FROM ${recordId}`;
    } else if (recordId && sql) {
      fullSql = `DELETE FROM ${recordId} WHERE ${sql}`;
    } else {
      fullSql = `DELETE FROM ${this.table}`;
      if (sql) fullSql += ` WHERE ${sql}`;
    }
    
    const result = await db.query(fullSql, vars);
    // DELETE in SurrealDB returns empty array on success
    return 1;
  }
}

export const usersDb = new SurrealAdapter('users');
export const foldersDb = new SurrealAdapter('folder');
export const collectionsDb = new SurrealAdapter('collection');
export const seasonsDb = new SurrealAdapter('season');
export const videosDb = new SurrealAdapter('video');
export const watchHistoryDb = new SurrealAdapter('watch_history');

export async function adminExists(): Promise<boolean> {
  const result = await db.query('SELECT * FROM users WHERE role = "admin" LIMIT 1');
  const records = result[0];
  return Array.isArray(records) && records.length > 0;
}

export async function getUserCount(): Promise<number> {
  const result = await db.query('SELECT count() FROM users GROUP ALL');
  const records = result[0];
  return (Array.isArray(records) && records.length > 0) ? records[0].count : 0;
}

export interface IUser { id?: string; _id?: string; username: string; email: string; password?: string; role: string; avatar?: string; followedCollections?: string[]; accessibleFolders?: string[]; watchLater?: string[]; createdAt?: Date; }
export interface IFolder { id?: string; _id?: string; name: string; description?: string; profileImageUrl?: string; bannerImageUrl?: string; createdAt?: Date; }
export interface ICollection { id?: string; _id?: string; folderId: string; name: string; description?: string; profileImageUrl?: string; bannerImageUrl?: string; createdAt?: Date; }
export interface ISeason { id?: string; _id?: string; collectionId: string; name: string; createdAt?: Date; }
export interface IVideo { id?: string; _id?: string; collectionId: string; seasonId?: string; title: string; description?: string; filename: string; duration?: string; fileSize?: number; size?: number; thumbnailUrl?: string; subtitleUrl?: string; subtitles?: string[]; viewCount: number; status: string; error?: string; md5?: string; type?: string; createdAt?: Date; }
export interface IWatchHistory { id?: string; _id?: string; userId: string; videoId: string; progress: number; lastWatched?: Date; }
