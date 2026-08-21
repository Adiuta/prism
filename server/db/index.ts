import Datastore from 'nedb-promises';
import path from 'path';
import fs from 'fs';
import { config } from '../config';

// Ensure DB directory exists
const dbDir = path.resolve(config.dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Create a security marker file to warn about the quarantine
const securityNotice = path.join(dbDir, '_QUARANTINE_DO_NOT_EXPOSE.txt');
if (!fs.existsSync(securityNotice)) {
  fs.writeFileSync(
    securityNotice,
    [
      '⚠️  QUARANTINED DATABASE DIRECTORY',
      '══════════════════════════════════',
      '',
      'This folder contains sensitive application data.',
      'DO NOT expose these files to the web or public access.',
      'DO NOT commit .db files to version control.',
      'DO NOT share these files with unauthorized parties.',
      '',
      'All passwords are hashed with bcrypt.',
      'Access is restricted to the backend server only.',
      '',
      `Created: ${new Date().toISOString()}`,
    ].join('\n'),
    'utf-8'
  );
}

// Users database
export const usersDb = Datastore.create({
  filename: path.join(dbDir, 'users.db'),
  autoload: true,
});

export const foldersDb = Datastore.create({
  filename: path.join(dbDir, 'folders.db'),
  autoload: true,
});

export const collectionsDb = Datastore.create({
  filename: path.join(dbDir, 'collections.db'),
  autoload: true,
});

export const seasonsDb = Datastore.create({
  filename: path.join(dbDir, 'seasons.db'),
  autoload: true,
});

export const videosDb = Datastore.create({
  filename: path.join(dbDir, 'videos.db'),
  autoload: true,
});

// Ensure unique email index
usersDb.ensureIndex({ fieldName: 'email', unique: true });

// User interface
export interface IUser {
  _id?: string;
  username: string;
  email: string;
  password: string;
  role: 'admin' | 'user';
  avatar: string;
  createdAt: string;
  updatedAt: string;
}

export interface IFolder {
  _id?: string;
  name: string;
  createdAt: string;
}

export interface ICollection {
  _id?: string;
  folderId: string;
  name: string;
  createdAt: string;
}

export interface ISeason {
  _id?: string;
  collectionId: string;
  name: string;
  createdAt: string;
}

export interface IVideo {
  _id?: string;
  collectionId: string;
  seasonId?: string; // Optional field
  title: string;
  filename: string;
  duration: string;
  createdAt: string;
}

// Helper: check if admin exists
export async function adminExists(): Promise<boolean> {
  const admin = await usersDb.findOne({ role: 'admin' });
  return !!admin;
}

// Helper: get user count
export async function getUserCount(): Promise<number> {
  return await usersDb.count({});
}

console.log(`📂 Database quarantined at: ${dbDir}`);
