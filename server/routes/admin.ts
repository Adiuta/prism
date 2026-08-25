import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static';

// Initialize fluent-ffmpeg with static binaries
// @ts-ignore
ffmpeg.setFfmpegPath(ffmpegStatic);
// @ts-ignore
ffmpeg.setFfprobePath(ffprobeStatic.path);

import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import { usersDb, foldersDb, collectionsDb, seasonsDb, videosDb, watchHistoryDb, IUser, IFolder, ICollection, ISeason, IVideo } from '../db';
import { authMiddleware, adminOnly, AuthRequest } from '../middleware/auth';

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', 'uploads', 'videos'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage });


import crypto from 'crypto';

async function calculateFastVideoHash(filePath: string): Promise<string> {
  const CHUNK_SIZE = 1024 * 1024; // 1MB
  return new Promise((resolve, reject) => {
    fs.stat(filePath, (err, stats) => {
      if (err) return reject(err);
      const size = stats.size;
      const hash = crypto.createHash('md5');
      
      if (size <= CHUNK_SIZE * 2) {
        const stream = fs.createReadStream(filePath);
        stream.on('data', data => hash.update(data));
        stream.on('end', () => resolve(hash.digest('hex')));
        stream.on('error', reject);
        return;
      }
      
      const startStream = fs.createReadStream(filePath, { start: 0, end: CHUNK_SIZE - 1 });
      startStream.on('data', data => hash.update(data));
      startStream.on('end', () => {
        const endStream = fs.createReadStream(filePath, { start: size - CHUNK_SIZE, end: size - 1 });
        endStream.on('data', data => hash.update(data));
        endStream.on('end', () => resolve(hash.digest('hex')));
        endStream.on('error', reject);
      });
      startStream.on('error', reject);
    });
  });
}

const router = Router();

// Apply auth and admin-only middleware to all routes in this file
router.use(authMiddleware);
router.use(adminOnly);

// ─── GET /api/admin/stats ───────────────────────────────────────────
router.get('/stats', async (_req: AuthRequest, res: Response) => {
  try {
    const totalUsers = await usersDb.count({});
    const admins = await usersDb.count({ role: 'admin' });
    const regularUsers = await usersDb.count({ role: 'user' });

    res.json({
      totalUsers,
      admins,
      regularUsers,
      systemStatus: 'Online',
      database: 'NeDB Quarantined'
    });
  } catch (err) {
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});

// ─── GET /api/admin/users ───────────────────────────────────────────
router.get('/users', async (_req: AuthRequest, res: Response) => {
  try {
    const users = await usersDb.find({}).sort({ createdAt: -1 }) as IUser[];
    
    // Remove passwords before sending to client
    const safeUsers = users.map(u => {
      const { password, ...safeUser } = u;
      return safeUser;
    });

    res.json(safeUsers);
  } catch (err) {
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});

// ─── FOLDERS MANAGEMENT ─────────────────────────────────────────────

router.get('/folders', async (_req: AuthRequest, res: Response) => {
  try {
    const folders = await foldersDb.find({}).sort({ createdAt: -1 });
    res.json(folders);
  } catch (err) {
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});

router.post('/folders', async (req: AuthRequest, res: Response) => {
  try {
    const { name } = req.body;
    if (!name || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'Valid folder name is required.' });
      return;
    }
    
    // Check for duplicate folder name
    const existing = await foldersDb.findOne({ name: name.trim() });
    if (existing) {
      res.status(400).json({ error: 'Folder with this name already exists.' });
      return;
    }

    const folder: IFolder = {
      name: name.trim()
    };
    
    const newFolder = await foldersDb.insert(folder);
    res.status(201).json(newFolder);
  } catch (err) {
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});

router.put('/folders/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    if (!name || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'Valid folder name is required.' });
      return;
    }
    
    const existing = await foldersDb.findOne({ name: name.trim() });
    if (existing && existing._id !== id) {
      res.status(400).json({ error: 'Folder with this name already exists.' });
      return;
    }

    const updateFields: any = { name: name.trim() };
    if (description !== undefined) updateFields.description = description;

    const numReplaced = await foldersDb.update({ _id: id }, { $set: updateFields }, {});
    if (numReplaced === 0) {
      res.status(404).json({ error: 'Folder not found.' });
      return;
    }
    
    const updated = await foldersDb.findOne({ _id: id });
    res.json(updated);
  } catch (err) {
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});


// ─── Helper: Deep-clean a single video (DB + files + user refs) ───
async function deleteVideoAndCleanup(video: any) {
  const id = video._id;
  
  // Remove from videosDb
  await videosDb.remove({ _id: id }, {});
  
  // Remove from all users' watchLater (only target users who have the array)
  // @ts-ignore
  await usersDb.update({ watchLater: { $exists: true } }, { $pull: { watchLater: id } }, { multi: true });
  
  // Remove all watch history for this video
  // @ts-ignore
  await watchHistoryDb.remove({ videoId: id }, { multi: true });
  
  // Delete physical video file
  if (video.filename) {
    try {
      const videoPath = path.join(__dirname, '..', 'uploads', 'videos', video.filename);
      if (fs.existsSync(videoPath)) fs.unlinkSync(videoPath);
    } catch (e) { /* silent */ }
  }
  
  // Delete physical thumbnail file
  if (video.thumbnailUrl) {
    try {
      const thumbPath = path.join(__dirname, '..', video.thumbnailUrl);
      if (fs.existsSync(thumbPath)) fs.unlinkSync(thumbPath);
    } catch (e) { /* silent */ }
  }
  
  // Delete physical subtitle file
  if (video.subtitleUrl) {
    try {
      const subPath = path.join(__dirname, '..', video.subtitleUrl);
      if (fs.existsSync(subPath)) fs.unlinkSync(subPath);
    } catch (e) { /* silent */ }
  }
}

// ─── Helper: Deep-clean all videos in a collection ───
async function deleteAllVideosInCollection(collectionId: string) {
  const videos = await videosDb.find({ collectionId });
  for (const video of videos) {
    await deleteVideoAndCleanup(video);
  }
  // Also delete all seasons in this collection
  await seasonsDb.remove({ collectionId }, { multi: true });
}

// ─── Helper: Deep-clean all collections in a folder ───
async function deleteAllCollectionsInFolder(folderId: string) {
  const collections = await collectionsDb.find({ folderId });
  for (const collection of collections) {
    await deleteAllVideosInCollection(collection._id!);
  }
  await collectionsDb.remove({ folderId }, { multi: true });
  
  // Remove folder from all users' accessibleFolders
  // @ts-ignore
  await usersDb.update({ accessibleFolders: { $exists: true } }, { $pull: { accessibleFolders: folderId } }, { multi: true });
}

router.delete('/folders/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const folder = await foldersDb.findOne({ _id: id });
    if (!folder) {
      res.status(404).json({ error: 'Folder not found.' });
      return;
    }
    
    // Cascading delete: all collections -> all videos -> all files
    await deleteAllCollectionsInFolder(id);
    
    // Delete the folder itself
    await foldersDb.remove({ _id: id }, {});
    
    res.json({ success: true, message: 'Folder and all contents permanently deleted.' });
  } catch (err) {
    console.error('Error cascading delete folder:', err);
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});

// ─── COLLECTIONS MANAGEMENT ─────────────────────────────────────────

// GET /api/admin/all-collections
router.get('/all-collections', async (req, res) => {
  try {
    const collections = await collectionsDb.find({}).sort({ createdAt: -1 });
    res.json(collections);
  } catch (err) {
    console.error('Error fetching all collections:', err);
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});

router.get('/collections', async (req: AuthRequest, res: Response) => {
  try {
    const { folderId } = req.query;
    if (!folderId || typeof folderId !== 'string') {
      res.status(400).json({ error: 'Folder ID is required.' });
      return;
    }
    const collections = await collectionsDb.find({ folderId }).sort({ createdAt: -1 });
    res.json(collections);
  } catch (err) {
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});

router.post('/collections', async (req: AuthRequest, res: Response) => {
  try {
    const { name, folderId } = req.body;
    if (!name || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'Valid collection name is required.' });
      return;
    }
    if (!folderId || typeof folderId !== 'string') {
      res.status(400).json({ error: 'Folder ID is required.' });
      return;
    }
    
    const existing = await collectionsDb.findOne({ name: name.trim(), folderId });
    if (existing) {
      res.status(400).json({ error: 'Collection with this name already exists in this folder.' });
      return;
    }

    const collection: ICollection = {
      folderId,
      name: name.trim()
    };
    
    const newCollection = await collectionsDb.insert(collection);
    res.status(201).json(newCollection);
  } catch (err) {
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});

router.put('/collections/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    if (!name || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'Valid collection name is required.' });
      return;
    }
    
    const col = await collectionsDb.findOne({ _id: id });
    if (!col) return res.status(404).json({ error: 'Collection not found' });

    const existing = await collectionsDb.findOne({ name: name.trim(), folderId: col.folderId });
    if (existing && existing._id !== id) {
      res.status(400).json({ error: 'Collection with this name already exists.' });
      return;
    }

    const updateFields: any = { name: name.trim() };
    if (description !== undefined) updateFields.description = description;

    await collectionsDb.update({ _id: id }, { $set: updateFields }, {});
    const updated = await collectionsDb.findOne({ _id: id });
    res.json(updated);
  } catch (err) {
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});

router.delete('/collections/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const collection = await collectionsDb.findOne({ _id: id });
    if (!collection) {
      res.status(404).json({ error: 'Collection not found.' });
      return;
    }
    
    // Cascading delete: all videos in this collection -> all files
    await deleteAllVideosInCollection(id);
    
    // Remove from all users' followedCollections
    // @ts-ignore
    await usersDb.update({ followedCollections: { $exists: true } }, { $pull: { followedCollections: id } }, { multi: true });
    
    // Delete the collection itself
    await collectionsDb.remove({ _id: id }, {});
    
    res.json({ success: true, message: 'Collection and all contents permanently deleted.' });
  } catch (err) {
    console.error('Error cascading delete collection:', err);
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});

// ─── SEASONS MANAGEMENT (OPTIONAL SUB-LEVEL) ──────────────────────────

router.get('/seasons', async (req: AuthRequest, res: Response) => {
  try {
    const { collectionId } = req.query;
    if (!collectionId || typeof collectionId !== 'string') {
      res.status(400).json({ error: 'Collection ID is required.' });
      return;
    }
    const seasons = await seasonsDb.find({ collectionId }).sort({ createdAt: -1 });
    res.json(seasons);
  } catch (err) {
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});

router.post('/seasons', async (req: AuthRequest, res: Response) => {
  try {
    const { name, collectionId } = req.body;
    if (!name || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'Valid season name is required.' });
      return;
    }
    if (!collectionId || typeof collectionId !== 'string') {
      res.status(400).json({ error: 'Collection ID is required.' });
      return;
    }
    
    const existing = await seasonsDb.findOne({ name: name.trim(), collectionId });
    if (existing) {
      res.status(400).json({ error: 'Season with this name already exists in this collection.' });
      return;
    }

    const season: ISeason = {
      collectionId,
      name: name.trim()
    };
    
    const newSeason = await seasonsDb.insert(season);
    res.status(201).json(newSeason);
  } catch (err) {
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});

router.put('/seasons/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    if (!name || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'Valid season name is required.' });
      return;
    }
    
    const season = await seasonsDb.findOne({ _id: id });
    if (!season) return res.status(404).json({ error: 'Season not found' });

    const existing = await seasonsDb.findOne({ name: name.trim(), collectionId: season.collectionId });
    if (existing && existing._id !== id) {
      res.status(400).json({ error: 'Season with this name already exists.' });
      return;
    }

    await seasonsDb.update({ _id: id }, { $set: { name: name.trim() } }, {});
    const updated = await seasonsDb.findOne({ _id: id });
    res.json(updated);
  } catch (err) {
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});

router.delete('/seasons/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const season = await seasonsDb.findOne({ _id: id });
    if (!season) {
      res.status(404).json({ error: 'Season not found.' });
      return;
    }
    
    // Delete all videos in this season
    const videos = await videosDb.find({ seasonId: id });
    for (const video of videos) {
      await deleteVideoAndCleanup(video);
    }
    
    // Delete the season itself
    await seasonsDb.remove({ _id: id }, {});
    
    res.json({ success: true, message: 'Season and all contents permanently deleted.' });
  } catch (err) {
    console.error('Error cascading delete season:', err);
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});

// ─── VIDEOS MANAGEMENT ─────────────────────────────────────────

router.get('/videos', async (req: AuthRequest, res: Response) => {
  try {
    const { collectionId, seasonId } = req.query;
    if (!collectionId || typeof collectionId !== 'string') {
      res.status(400).json({ error: 'Collection ID is required.' });
      return;
    }
    const query: any = { collectionId };
    if (seasonId === 'null') {
      query.seasonId = { $exists: false }; // Fetch standalone videos that have no seasonId
    } else if (seasonId) {
      query.seasonId = seasonId;
    }
    
    const videos = await videosDb.find(query).sort({ createdAt: -1 });
    res.json(videos);
  } catch (err) {
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});


// Helper function to convert SRT to VTT
function srtToVtt(srtContent) {
  return 'WEBVTT\n\n' + srtContent
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
}

// Custom upload configuration for videos and subtitles


// Helper: clean extracted VTT files from karaoke/ASS artifacts
function cleanVttFile(vttPath: string) {
  function parseTime(str: string) {
    const parts = str.trim().split(':');
    let h = 0, m = 0, s = 0;
    if (parts.length === 3) { h = parseInt(parts[0]); m = parseInt(parts[1]); s = parseFloat(parts[2]); }
    else { m = parseInt(parts[0]); s = parseFloat(parts[1]); }
    return h * 3600 + m * 60 + s;
  }
  function formatTime(seconds: number) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    const ms = Math.round((s - Math.floor(s)) * 1000);
    return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(Math.floor(s)).padStart(2,'0')}.${String(ms).padStart(3,'0')}`;
  }

  const content = fs.readFileSync(vttPath, 'utf8');
  const cues: { startTime: number; endTime: number; duration: number; text: string }[] = [];
  const blocks = content.split(/\n\n+/);

  for (const block of blocks) {
    const lines = block.trim().split('\n');
    let timeIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes('-->')) { timeIdx = i; break; }
    }
    if (timeIdx === -1) continue;
    const timeParts = lines[timeIdx].split('-->');
    if (timeParts.length !== 2) continue;
    const startTime = parseTime(timeParts[0]);
    const endTime = parseTime(timeParts[1]);
    let text = lines.slice(timeIdx + 1).join('\n').trim();
    text = text.replace(/\{[^}]+\}/g, '').trim();
    if (!text) continue;
    cues.push({ startTime, endTime, duration: endTime - startTime, text });
  }

  const filtered: typeof cues = [];
  for (const cue of cues) {
    const plainText = cue.text.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (plainText.length <= 3) continue;
    if (cue.duration < 0.2) continue;
    if (/^m\s+-?\d+/.test(plainText)) continue;
    if (/^[a-z]{1,6}$/.test(plainText)) continue;
    const last = filtered[filtered.length - 1];
    if (last && last.text === cue.text && (cue.startTime - last.endTime) < 1.0) {
      last.endTime = Math.max(last.endTime, cue.endTime); continue;
    }
    filtered.push({ ...cue });
  }

  let newContent = 'WEBVTT\n\n';
  for (const cue of filtered) {
    newContent += formatTime(cue.startTime) + ' --> ' + formatTime(cue.endTime) + '\n' + cue.text + '\n\n';
  }
  fs.writeFileSync(vttPath, newContent);
}

// Helper function to extract embedded subtitle using ffmpeg
function extractEmbeddedSubtitle(videoPath: string, outputDir: string, filenameBase: string): Promise<string | null> {
  return new Promise((resolve) => {
    // First probe the file to see if it has subtitle streams
    ffmpeg.ffprobe(videoPath, (err, metadata) => {
      if (err || !metadata) {
        console.error('Error probing video for subtitles:', err);
        return resolve(null);
      }

      const subtitleStreams = metadata.streams.filter(s => s.codec_type === 'subtitle');
      if (subtitleStreams.length === 0) {
        return resolve(null); // No embedded subtitles
      }

      // Pick the first subtitle stream (often index 0 amongst subtitles)
      const streamIndex = subtitleStreams[0].index;
      const vttFilename = `${filenameBase}_extracted.vtt`;
      const vttPath = path.join(outputDir, vttFilename);

      // Extract the stream and convert to vtt
      ffmpeg(videoPath)
        .outputOptions([`-map 0:${streamIndex}`])
        .output(vttPath)
        .on('end', () => {
          try {
            cleanVttFile(vttPath);
          } catch(e) {
            console.error('Error cleaning VTT:', e);
          }
          resolve(`/uploads/subtitles/${vttFilename}`);
        })
        .on('error', (err) => {
          console.error('Error extracting embedded subtitle:', err);
          resolve(null);
        })
        .run();
    });
  });
}


// Helper function to generate a thumbnail from a video using ffmpeg
function generateThumbnail(videoPath, outputDir, filenameBase) {
  return new Promise((resolve) => {
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    
    const thumbFilename = filenameBase + '_thumb.jpg';
    const thumbPath = path.join(outputDir, thumbFilename);
    
    // First get the duration to seek to 25%
    ffmpeg.ffprobe(videoPath, (err, metadata) => {
      if (err) {
        console.error('Error probing video for thumbnail:', err);
        return resolve(null);
      }
      
      const duration = metadata.format.duration || 10;
      const seekTime = Math.floor(duration * 0.25);
      
      ffmpeg(videoPath)
        .seekInput(seekTime)
        .frames(1)
        .outputOptions(['-vf', 'scale=640:-1'])
        .output(thumbPath)
        .on('end', () => {
          resolve('/uploads/thumbnails/' + thumbFilename);
        })
        .on('error', (err) => {
          console.error('Error generating thumbnail:', err);
          resolve(null);
        })
        .run();
    });
  });
}

const uploadFields = upload.fields([
  { name: 'file', maxCount: 1 },
  { name: 'subtitle', maxCount: 1 }
]);

router.post('/videos', uploadFields, async (req, res) => {
  try {
    const { title, collectionId, seasonId, duration, type, thumbnailUrl } = req.body;
    
    if (!title || typeof title !== 'string' || !title.trim()) {
      res.status(400).json({ error: 'Valid video title is required.' });
      return;
    }
    if (!collectionId || typeof collectionId !== 'string') {
      res.status(400).json({ error: 'Collection ID is required.' });
      return;
    }
    
    // @ts-ignore
    const files = req.files;
    if (!files || !files.file || files.file.length === 0) {
      res.status(400).json({ error: 'Video file is required.' });
      return;
    }
    
    const videoFile = files.file[0];
    let subtitleUrl = '';
    
    // Calculate MD5 hash and get file size
    let videoMd5 = '';
    let videoFileSize = videoFile.size;
    try {
      videoMd5 = await calculateFastVideoHash(videoFile.path);
    } catch (e) {
      console.error('Failed to hash video', e);
    }

    // Handle Subtitle
    if (files.subtitle && files.subtitle.length > 0) {
      const subFile = files.subtitle[0];
      const ext = path.extname(subFile.originalname).toLowerCase();
      
      if (ext === '.srt' || ext === '.vtt') {
        const subPathDir = path.join(__dirname, '..', 'uploads', 'subtitles');
        if (!fs.existsSync(subPathDir)) {
          fs.mkdirSync(subPathDir, { recursive: true });
        }
        
        const subFilename = Date.now() + '-' + Math.round(Math.random() * 1E9) + '.vtt';
        const finalSubPath = path.join(subPathDir, subFilename);
        
        const content = fs.readFileSync(subFile.path, 'utf8');
        if (ext === '.srt') {
          fs.writeFileSync(finalSubPath, srtToVtt(content));
        } else {
          fs.writeFileSync(finalSubPath, content);
        }
        subtitleUrl = '/uploads/subtitles/' + subFilename;
        
        try { fs.unlinkSync(subFile.path); } catch (e) {}
      }
    } else {
      // No external subtitle provided. Check for embedded subtitle!
      const subPathDir = path.join(__dirname, '..', 'uploads', 'subtitles');
      if (!fs.existsSync(subPathDir)) {
        fs.mkdirSync(subPathDir, { recursive: true });
      }
      
      const filenameBase = videoFile.filename.replace(/\.[^/.]+$/, ""); // strip extension
      const extractedUrl = await extractEmbeddedSubtitle(videoFile.path, subPathDir, filenameBase);
      if (extractedUrl) {
        subtitleUrl = extractedUrl;
      }
    }
    
    // Auto-generate thumbnail from video using ffmpeg
    const thumbDir = path.join(__dirname, '..', 'uploads', 'thumbnails');
    const thumbBase = videoFile.filename.replace(/\.[^/.]+$/, '');
    const generatedThumbUrl = await generateThumbnail(videoFile.path, thumbDir, thumbBase);
    
    // Auto-detect duration using ffprobe
    let videoDuration = duration || 'Unknown';
    if (videoDuration === 'Unknown') {
      try {
        videoDuration = await new Promise((resolve) => {
          ffmpeg.ffprobe(videoFile.path, (err, metadata) => {
            if (err || !metadata) return resolve('Unknown');
            const dur = metadata.format.duration;
            if (dur) return resolve(String(Number(dur).toFixed(2)));
            resolve('Unknown');
          });
        });
      } catch (e) { /* silent */ }
    }
    








    const video: any = {
      collectionId,
      title: title.trim(),
      filename: videoFile.filename,
      fileSize: videoFile.size,
      md5: videoMd5,
      duration: videoDuration,
      type: type || 'long',
      thumbnailUrl: generatedThumbUrl || '',
      subtitleUrl: subtitleUrl || undefined
    };
    
    if (seasonId) {
      video.seasonId = seasonId;
    }
    
//     // Check for duplicate video (Strict check by Title and Collection)
//     const existingVideo = await videosDb.findOne({ 
//       title: video.title, 
//       collectionId: video.collectionId 
//     });
//     
//     if (existingVideo) {
//       // Clean up uploaded files since we're rejecting it
//       try { fs.unlinkSync(videoFile.path); } catch (e) {}
//       if (subtitleUrl) {
//         try { fs.unlinkSync(path.join(__dirname, '..', subtitleUrl)); } catch (e) {}
//       }
//       res.status(409).json({ error: `Duplicate video: "${video.title}" already exists in this collection.` });
//       return;
//     }
//     
    const newVideo = await videosDb.insert(video);
    res.status(201).json(newVideo);
  } catch (err) {
    console.error('Error uploading video:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});

router.put('/videos/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { title } = req.body;
    if (!title || typeof title !== 'string' || !title.trim()) {
      res.status(400).json({ error: 'Valid video title is required.' });
      return;
    }
    
    const numReplaced = await videosDb.update({ _id: id }, { $set: { title: title.trim() } }, {});
    if (numReplaced === 0) {
      res.status(404).json({ error: 'Video not found.' });
      return;
    }
    
    const updated = await videosDb.findOne({ _id: id });
    res.json(updated);
  } catch (err) {
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});

router.delete('/videos/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const video = await videosDb.findOne({ _id: id });
    if (!video) {
      res.status(404).json({ error: 'Video not found.' });
      return;
    }
    
    await deleteVideoAndCleanup(video);
    
    runDatabaseCleanAndRepair();
    res.json({ success: true, message: 'Video and all associated data permanently deleted.' });
  } catch (err) {
    console.error('Error deleting video:', err);
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});

router.put('/users/:id/folders', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { accessibleFolders } = req.body;
    
    if (!Array.isArray(accessibleFolders)) {
      res.status(400).json({ error: 'accessibleFolders must be an array of folder IDs.' });
      return;
    }

    const user = await usersDb.findOne({ _id: id });
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    
    if (user.role === 'admin') {
      res.status(400).json({ error: 'Cannot restrict access for admin users.' });
      return;
    }

    await usersDb.update({ _id: id }, { $set: { accessibleFolders } }, {});
    const updated = await usersDb.findOne({ _id: id });
    if (updated) {
      const { password, ...safeUser } = updated as any;
      res.json(safeUser);
    } else {
      res.status(404).json({ error: 'User not found after update.' });
    }
  } catch (err) {
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});


router.delete('/users/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const user = await usersDb.findOne({ _id: id });
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    
    // Prevent admin from deleting themselves
    if (req.user?._id === id) {
      res.status(400).json({ error: 'Cannot delete yourself.' });
      return;
    }
    
    // Delete all watch history for this user
    // @ts-ignore
    await watchHistoryDb.remove({ userId: id }, { multi: true });
    
    // Delete user record
    await usersDb.remove({ _id: id }, {});
    
    res.json({ success: true, message: 'User and all associated data permanently deleted.' });
  } catch (err) {
    console.error('Error deleting user:', err);
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});



// ─── Channel Customization ─────────────────────────────────────────

// Multer storage for channel images (profile & banner)
const channelImageStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '..', 'uploads', 'channels');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const channelUpload = multer({ 
  storage: channelImageStorage,
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  },
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB max
});

// POST /api/admin/collections/:id/profile - Upload channel profile image
router.post('/collections/:id/profile', channelUpload.single('profile'), async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const col = await collectionsDb.findOne({ _id: id });
    if (!col) return res.status(404).json({ error: 'Collection not found' });

    if (!req.file) return res.status(400).json({ error: 'No image file provided' });

    // Delete old profile image if exists
    if (col.profileImageUrl) {
      const oldPath = path.join(__dirname, '..', col.profileImageUrl.replace('/uploads/', 'uploads/'));
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    const profileImageUrl = '/uploads/channels/' + req.file.filename;
    await collectionsDb.update({ _id: id }, { $set: { profileImageUrl } }, {});
    const updated = await collectionsDb.findOne({ _id: id });
    res.json(updated);
  } catch (err) {
    console.error('Profile upload error:', err);
    res.status(500).json({ error: 'Failed to upload profile image.' });
  }
});

// POST /api/admin/collections/:id/banner - Upload channel banner image
router.post('/collections/:id/banner', channelUpload.single('banner'), async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const col = await collectionsDb.findOne({ _id: id });
    if (!col) return res.status(404).json({ error: 'Collection not found' });

    if (!req.file) return res.status(400).json({ error: 'No image file provided' });

    // Delete old banner image if exists
    if (col.bannerImageUrl) {
      const oldPath = path.join(__dirname, '..', col.bannerImageUrl.replace('/uploads/', 'uploads/'));
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    const bannerImageUrl = '/uploads/channels/' + req.file.filename;
    await collectionsDb.update({ _id: id }, { $set: { bannerImageUrl } }, {});
    const updated = await collectionsDb.findOne({ _id: id });
    res.json(updated);
  } catch (err) {
    console.error('Banner upload error:', err);
    res.status(500).json({ error: 'Failed to upload banner image.' });
  }
});

// POST /api/admin/folders/:id/profile - Upload folder profile image
router.post('/folders/:id/profile', channelUpload.single('profile'), async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const folder = await foldersDb.findOne({ _id: id });
    if (!folder) return res.status(404).json({ error: 'Folder not found' });

    if (!req.file) return res.status(400).json({ error: 'No image file provided' });

    if (folder.profileImageUrl) {
      const oldPath = path.join(__dirname, '..', folder.profileImageUrl.replace('/uploads/', 'uploads/'));
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    const profileImageUrl = '/uploads/channels/' + req.file.filename;
    await foldersDb.update({ _id: id }, { $set: { profileImageUrl } }, {});
    const updated = await foldersDb.findOne({ _id: id });
    res.json(updated);
  } catch (err) {
    console.error('Profile upload error:', err);
    res.status(500).json({ error: 'Failed to upload profile image.' });
  }
});

// POST /api/admin/folders/:id/banner - Upload folder banner image
router.post('/folders/:id/banner', channelUpload.single('banner'), async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const folder = await foldersDb.findOne({ _id: id });
    if (!folder) return res.status(404).json({ error: 'Folder not found' });

    if (!req.file) return res.status(400).json({ error: 'No image file provided' });

    if (folder.bannerImageUrl) {
      const oldPath = path.join(__dirname, '..', folder.bannerImageUrl.replace('/uploads/', 'uploads/'));
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    const bannerImageUrl = '/uploads/channels/' + req.file.filename;
    await foldersDb.update({ _id: id }, { $set: { bannerImageUrl } }, {});
    const updated = await foldersDb.findOne({ _id: id });
    res.json(updated);
  } catch (err) {
    console.error('Banner upload error:', err);
    res.status(500).json({ error: 'Failed to upload banner image.' });
  }
});

// PUT /api/admin/collections/:id/customize - Update channel description & metadata
router.put('/collections/:id/customize', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { description } = req.body;
    const col = await collectionsDb.findOne({ _id: id });
    if (!col) return res.status(404).json({ error: 'Collection not found' });

    const updateFields: any = {};
    if (description !== undefined) updateFields.description = description;

    await collectionsDb.update({ _id: id }, { $set: updateFields }, {});
    const updated = await collectionsDb.findOne({ _id: id });
    res.json(updated);
  } catch (err) {
    console.error('API ERROR [admin.ts]:', err);
      res.status(500).json({ error: String(err.message || err) });
  }
});


// ─── POST /api/admin/scan ─────────────────────────────────────────
// Scans the uploads folder for new videos and maps them into Folders -> Collections -> Seasons
router.post('/scan', async (req: AuthRequest, res: Response) => {
  try {
    const rootDir = path.join(__dirname, '..', 'uploads');
    if (!fs.existsSync(rootDir)) {
      return res.status(400).json({ error: 'Uploads directory does not exist' });
    }

    const VIDEO_EXTS = ['.mp4', '.mkv', '.webm', '.ogg', '.mov', '.avi', '.ts', '.flv'];
    const IGNORE_DIRS = ['channels', 'thumbnails', 'subtitles', 'node_modules', '.git'];

    let addedFolders = 0;
    let addedCollections = 0;
    let addedSeasons = 0;
    
    let addedVideos = 0;

    // We need to deduplicate videos by checking filename and size
    const existingVideos = await videosDb.find({});
    
    // Backfill missing MD5 for existing videos
    const videosMissingMd5 = existingVideos.filter((v: any) => !v.md5);
    for (const v of videosMissingMd5) {
      try {
        const fullPath = path.join(rootDir, 'videos', v.filename); // Assuming videos are in uploads/videos
        if (fs.existsSync(fullPath)) {
          const md5 = await calculateFastVideoHash(fullPath);
          await videosDb.update({ _id: v._id }, { $set: { md5 } });
          v.md5 = md5; // update local object
        }
      } catch (err) {
        console.error('Backfill md5 error for', v.filename, err);
      }
    }

    // key: filename::filesize
    const existingKeys = new Set(
      existingVideos.map((v: any) => `${v.filename}::${v.fileSize || 0}`)
    );

    const scanDirectory = async (currentPath: string, depth: number) => {
      if (depth > 5) return;

      const entries = fs.readdirSync(currentPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(currentPath, entry.name);
        
        if (entry.isDirectory()) {
          if (IGNORE_DIRS.includes(entry.name)) continue;
          await scanDirectory(fullPath, depth + 1);
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase();
          if (VIDEO_EXTS.includes(ext)) {
            const stat = fs.statSync(fullPath);
            const fileKey = `${entry.name}::${stat.size}`;
            
            if (existingKeys.has(fileKey)) {
              continue; // Already in DB
            }

            // Map hierarchy based on relative path from rootDir
            const relPath = path.relative(rootDir, currentPath);
            const components = relPath.split(path.sep).filter(Boolean);

            let folderName = 'Unsorted';
            let collectionName = 'Unsorted Collection';
            let seasonName = 'Season 1';

            if (components.length >= 1) {
              if (components[0] === 'videos') {
                 // If it is inside uploads/videos/Folder/Collection/Season
                 if (components.length > 1) folderName = components[1];
                 if (components.length > 2) collectionName = components[2];
                 if (components.length > 3) seasonName = components[3];
              } else {
                 folderName = components[0];
                 if (components.length > 1) collectionName = components[1];
                 if (components.length > 2) seasonName = components[2];
              }
            }

            // Create or get Folder
            let folder = await foldersDb.findOne({ name: folderName });
            if (!folder) {
              const newFolder = { name: folderName };
              folder = await foldersDb.insert(newFolder);
              addedFolders++;
            }

            // Create or get Collection
            let collection = await collectionsDb.findOne({ name: collectionName, folderId: folder._id });
            if (!collection) {
              const newCollection = { 
                folderId: folder._id, 
                name: collectionName 
              };
              collection = await collectionsDb.insert(newCollection);
              addedCollections++;
            }

            // Create or get Season
            let season = await seasonsDb.findOne({ name: seasonName, collectionId: collection._id });
            if (!season) {
              const newSeason = {
                collectionId: collection._id,
                name: seasonName
              };
              season = await seasonsDb.insert(newSeason);
              addedSeasons++;
            }

            // Add Video
            // Calculate relative filename from uploads/videos/
            let relToVideos = path.relative(path.join(rootDir, 'videos'), fullPath).replace(/\\/g, '/');
            if (relToVideos.startsWith('..')) {
               // If it's outside videos folder but inside uploads, just use it
               relToVideos = path.relative(rootDir, fullPath).replace(/\\/g, '/');
            }

            let videoMd5 = '';
            try {
              videoMd5 = await calculateFastVideoHash(fullPath);
            } catch(e) {}
            
            const newVideo: any = {
              collectionId: collection._id,
              seasonId: season._id,
              title: path.parse(entry.name).name, // filename without extension
              filename: relToVideos,
              fileSize: stat.size,
              md5: videoMd5,
              duration: 'Unknown',
              thumbnailUrl: '',
              type: 'long'
            };
            
            await videosDb.insert(newVideo);
            addedVideos++;
            existingKeys.add(fileKey);
          }
        }
      }
    };

    await scanDirectory(rootDir, 0);

    res.json({
      success: true,
      addedFolders,
      addedCollections,
      addedSeasons,
      addedVideos
    });

  } catch (err) {
    console.error('Scan error:', err);
    res.status(500).json({ error: 'Internal server error during scan' });
  }
});


// ─── GET /api/admin/duplicates ──────────────────────────────────────
router.get('/duplicates', async (req: AuthRequest, res: Response) => {
  try {
    const allVideos = await videosDb.find({}) as any[];
    
    // Group by md5
    const groups: { [key: string]: any[] } = {};
    for (const v of allVideos) {
      if (!v.md5) continue;
      if (!groups[v.md5]) groups[v.md5] = [];
      groups[v.md5].push(v);
    }
    
    // Filter only groups with > 1 videos
    const duplicates: any[][] = [];
    for (const key in groups) {
      if (groups[key].length > 1) {
        duplicates.push(groups[key]);
      }
    }
    
    res.json(duplicates);
  } catch (err) {
    console.error('Duplicates error', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});


// Background task to clean and repair DB
async function runDatabaseCleanAndRepair() {
  console.log('[AUTO-REPAIR] Starting database clean and repair...');
  try {
    const rootDir = path.join(__dirname, '..', 'uploads');
    const videos = await videosDb.find({}) as any[];
    
    let deletedCount = 0;
    let repairedThumbs = 0;
    let repairedSubs = 0;

    for (const video of videos) {
      // 1. Check physical file
      // filename is usually relative to uploads/videos/ like "Unsort (3).mp4"
      const fullVideoPath = path.join(rootDir, 'videos', video.filename);
      
      if (!fs.existsSync(fullVideoPath)) {
        // Missing! Cascade Delete
        console.log(`[AUTO-REPAIR] Video missing on disk: ${video.title}. Deleting...`);
        await videosDb.remove({ _id: video._id });
        
        // Remove from watchHistory
        await watchHistoryDb.remove({ videoId: video._id }, { multi: true });
        
        // Remove from users watchLater
        const users = await usersDb.find({}) as any[];
        for (const user of users) {
          if (user.watchLater && user.watchLater.includes(video._id)) {
            const newWl = user.watchLater.filter((id: string) => id !== video._id);
            await usersDb.update({ _id: user._id }, { $set: { watchLater: newWl } });
          }
        }
        deletedCount++;
      } else {
        // 2. Check Thumbnail
        let needUpdate = false;
        const updates: any = {};
        
        let thumbMissing = false;
        if (video.thumbnailUrl) {
          const thumbPath = path.join(rootDir, '..', video.thumbnailUrl); // /uploads/thumbnails/...
          if (!fs.existsSync(thumbPath)) thumbMissing = true;
        } else {
          thumbMissing = true;
        }
        
        if (thumbMissing) {
          console.log(`[AUTO-REPAIR] Repairing thumbnail for: ${video.title}`);
          const basename = Date.now() + '-' + Math.round(Math.random() * 1E9);
          const newThumbUrl = await generateThumbnail(fullVideoPath, path.join(rootDir, 'thumbnails'), basename);
          if (newThumbUrl) {
            updates.thumbnailUrl = newThumbUrl;
            needUpdate = true;
            repairedThumbs++;
          }
        }

        // 3. Check Subtitle
        let subMissing = false;
        if (video.subtitleUrl) {
          const subPath = path.join(rootDir, '..', video.subtitleUrl);
          if (!fs.existsSync(subPath)) subMissing = true;
        } else {
          // If it didn't have one, we can try to extract it just in case
          subMissing = true; 
        }

        if (subMissing) {
           const basename = Date.now() + '-' + Math.round(Math.random() * 1E9);
           const newSubUrl = await extractEmbeddedSubtitle(fullVideoPath, path.join(rootDir, 'subtitles'), basename);
           if (newSubUrl) {
              console.log(`[AUTO-REPAIR] Found/Repaired subtitle for: ${video.title}`);
              updates.subtitleUrl = newSubUrl;
              needUpdate = true;
              repairedSubs++;
           }
        }

        if (needUpdate) {
          await videosDb.update({ _id: video._id }, { $set: updates });
        }
      }
    }
    
    console.log(`[AUTO-REPAIR] Done! Deleted ${deletedCount} orphans, Repaired ${repairedThumbs} thumbs, ${repairedSubs} subs.`);
  } catch(e) {
    console.error('[AUTO-REPAIR] Error during clean/repair:', e);
  }
}

// ─── GET /api/admin/repair ──────────────────────────────────────────
router.get('/repair', async (req: AuthRequest, res: Response) => {
  // Trigger in background
  runDatabaseCleanAndRepair();
  res.json({ message: 'Repair task started in background.' });
});

router.delete('/test-delete-folder/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await foldersDb.remove({ _id: id }, {});
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: String(err.stack || err.message) });
  }
});
export default router;

router.post('/test-season', async (req, res) => {
  try {
    const newSeason = await seasonsDb.insert({ collectionId: 'collection:test', name: 'Test Season ' + Date.now() });
    res.status(201).json(newSeason);
  } catch (err) {
      res.status(500).json({ error: String(err.message || err) });
  }
});
