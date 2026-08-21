import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import { usersDb, foldersDb, collectionsDb, seasonsDb, videosDb, IUser, IFolder, ICollection, ISeason, IVideo } from '../db';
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
    res.status(500).json({ error: 'Internal server error.' });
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
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// ─── FOLDERS MANAGEMENT ─────────────────────────────────────────────

router.get('/folders', async (_req: AuthRequest, res: Response) => {
  try {
    const folders = await foldersDb.find({}).sort({ createdAt: -1 });
    res.json(folders);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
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
      name: name.trim(),
      createdAt: new Date().toISOString()
    };
    
    const newFolder = await foldersDb.insert(folder);
    res.status(201).json(newFolder);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.put('/folders/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    if (!name || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'Valid folder name is required.' });
      return;
    }
    
    const existing = await foldersDb.findOne({ name: name.trim() });
    if (existing && existing._id !== id) {
      res.status(400).json({ error: 'Folder with this name already exists.' });
      return;
    }

    const numReplaced = await foldersDb.update({ _id: id }, { $set: { name: name.trim() } }, {});
    if (numReplaced === 0) {
      res.status(404).json({ error: 'Folder not found.' });
      return;
    }
    
    const updated = await foldersDb.findOne({ _id: id });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.delete('/folders/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const numRemoved = await foldersDb.remove({ _id: id }, {});
    if (numRemoved === 0) {
      res.status(404).json({ error: 'Folder not found.' });
      return;
    }
    res.json({ success: true, message: 'Folder deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// ─── COLLECTIONS MANAGEMENT ─────────────────────────────────────────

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
    res.status(500).json({ error: 'Internal server error.' });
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
      name: name.trim(),
      createdAt: new Date().toISOString()
    };
    
    const newCollection = await collectionsDb.insert(collection);
    res.status(201).json(newCollection);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.put('/collections/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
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

    await collectionsDb.update({ _id: id }, { $set: { name: name.trim() } }, {});
    const updated = await collectionsDb.findOne({ _id: id });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.delete('/collections/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const numRemoved = await collectionsDb.remove({ _id: id }, {});
    if (numRemoved === 0) {
      res.status(404).json({ error: 'Collection not found.' });
      return;
    }
    res.json({ success: true, message: 'Collection deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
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
    res.status(500).json({ error: 'Internal server error.' });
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
      name: name.trim(),
      createdAt: new Date().toISOString()
    };
    
    const newSeason = await seasonsDb.insert(season);
    res.status(201).json(newSeason);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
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
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.delete('/seasons/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const numRemoved = await seasonsDb.remove({ _id: id }, {});
    if (numRemoved === 0) {
      res.status(404).json({ error: 'Season not found.' });
      return;
    }
    res.json({ success: true, message: 'Season deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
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
    if (seasonId) {
      query.seasonId = seasonId;
    } else if (seasonId === 'null') {
      query.seasonId = { $exists: false }; // Fetch standalone videos that have no seasonId
    }
    
    const videos = await videosDb.find(query).sort({ createdAt: -1 });
    res.json(videos);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.post('/videos', upload.single('file'), async (req: AuthRequest, res: Response) => {
  try {
    const { title, collectionId, seasonId } = req.body;
    
    if (!title || typeof title !== 'string' || !title.trim()) {
      res.status(400).json({ error: 'Valid video title is required.' });
      return;
    }
    if (!collectionId || typeof collectionId !== 'string') {
      res.status(400).json({ error: 'Collection ID is required.' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'Video file is required.' });
      return;
    }
    
    const video: IVideo = {
      collectionId,
      title: title.trim(),
      filename: req.file.filename,
      duration: 'Unknown', // Need ffmpeg to parse accurately, defaulting to Unknown
      createdAt: new Date().toISOString()
    };
    
    if (seasonId) {
      video.seasonId = seasonId;
    }
    
    const newVideo = await videosDb.insert(video);
    res.status(201).json(newVideo);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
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
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.delete('/videos/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const numRemoved = await videosDb.remove({ _id: id }, {});
    if (numRemoved === 0) {
      res.status(404).json({ error: 'Video not found.' });
      return;
    }
    res.json({ success: true, message: 'Video deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

export default router;
