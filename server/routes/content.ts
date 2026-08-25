import { Router, Response } from 'express';
import { foldersDb, collectionsDb, seasonsDb, videosDb, watchHistoryDb, usersDb, IFolder, ICollection, ISeason, IVideo, IWatchHistory, IUser } from '../db';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// Apply auth middleware to all content routes (requires login)
router.use(authMiddleware);

// Helper to check if user has access to a specific folder
const hasFolderAccess = (req: AuthRequest, folderId: string) => {
  if (req.user?.role === 'admin') return true;
  if (!req.user?.accessibleFolders) return false;
  return req.user.accessibleFolders.includes(folderId);
};

// ─── GET /api/content/folders ───────────────────────────────────────────
router.get('/folders', async (req: AuthRequest, res: Response) => {
  try {
    const folders = await foldersDb.find({}).sort({ createdAt: -1 }) as IFolder[];
    
    // Filter folders based on user permissions
    const accessible = folders.filter(f => hasFolderAccess(req, f._id!));
    res.json(accessible);
  } catch (err) {
    console.error(err); res.status(500).json({ error: 'Internal server error.' });
  }
});

// GET /api/content/all-collections - all collections accessible by user
router.get('/all-collections', async (req: AuthRequest, res: Response) => {
  try {
    const collections = await collectionsDb.find({}).sort({ createdAt: -1 }) as ICollection[];
    const accessible = collections.filter(c => hasFolderAccess(req, c.folderId));
    res.json(accessible);
  } catch (err) {
    console.error(err); res.status(500).json({ error: 'Internal server error.' });
  }
});

// ─── GET /api/content/collections ───────────────────────────────────────
router.get('/collections', async (req: AuthRequest, res: Response) => {
  try {
    const { folderId } = req.query;
    if (!folderId || typeof folderId !== 'string') {
      res.status(400).json({ error: 'Folder ID is required.' });
      return;
    }
    
    // Validate folder access
    if (!hasFolderAccess(req, folderId)) {
      res.status(403).json({ error: 'Access denied to this folder.' });
      return;
    }

    const collections = await collectionsDb.find({ folderId }).sort({ createdAt: -1 });
    res.json(collections);
  } catch (err) {
    console.error(err); res.status(500).json({ error: 'Internal server error.' });
  }
});

// ─── GET /api/content/seasons ───────────────────────────────────────────
router.get('/seasons', async (req: AuthRequest, res: Response) => {
  try {
    const { collectionId } = req.query;
    if (!collectionId || typeof collectionId !== 'string') {
      res.status(400).json({ error: 'Collection ID is required.' });
      return;
    }
    
    const collection = await collectionsDb.findOne({ _id: collectionId }) as ICollection;
    if (!collection) {
      res.status(404).json({ error: 'Collection not found.' });
      return;
    }

    // Validate folder access through collection
    if (!hasFolderAccess(req, collection.folderId)) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    const seasons = await seasonsDb.find({ collectionId }).sort({ createdAt: -1 });
    res.json(seasons);
  } catch (err) {
    console.error(err); res.status(500).json({ error: 'Internal server error.' });
  }
});

// ─── GET /api/content/videos ────────────────────────────────────────────
router.get('/videos', async (req: AuthRequest, res: Response) => {
  try {
    const { collectionId, seasonId } = req.query;
    if (!collectionId || typeof collectionId !== 'string') {
      res.status(400).json({ error: 'Collection ID is required.' });
      return;
    }
    
    const collection = await collectionsDb.findOne({ _id: collectionId }) as ICollection;
    if (!collection) {
      res.status(404).json({ error: 'Collection not found.' });
      return;
    }

    // Validate folder access through collection
    if (!hasFolderAccess(req, collection.folderId)) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    const query: any = { collectionId };
    if (seasonId) {
      query.seasonId = seasonId;
    } else if (seasonId === 'null') {
      query.seasonId = { $exists: false }; 
    }
    
    const videos = await videosDb.find(query).sort({ createdAt: -1 });
    res.json(videos);
  } catch (err) {
    console.error(err); res.status(500).json({ error: 'Internal server error.' });
  }
});

// ─── GET /api/content/mix ──────────────────────────────────────────────────
router.get('/mix', async (req: AuthRequest, res: Response) => {
  try {
    const { folderId } = req.query;
    // 1. Get all accessible folders
    let accessibleFolderIds: string[] = [];
    if (req.user?.role === 'admin') {
      const allFolders = await foldersDb.find({}) as IFolder[];
      accessibleFolderIds = allFolders.map(f => f._id!);
    } else {
      accessibleFolderIds = req.user?.accessibleFolders || [];
    }

    if (folderId && typeof folderId === 'string' && folderId !== 'All') {
      if (!accessibleFolderIds.includes(folderId)) {
        return res.status(403).json({ error: 'Access denied to folder' });
      }
      accessibleFolderIds = [folderId];
    }

    if (accessibleFolderIds.length === 0) {
      return res.json([]);
    }

    // 2. Get all collections in those folders
    const collections = await collectionsDb.find({ folderId: { $in: accessibleFolderIds } }) as ICollection[];
    const collectionIds = collections.map(c => c._id!);
    
    // Map for fast collection name lookup
    const collectionMap = new Map(collections.map(c => [c._id, c.name]));

    if (collectionIds.length === 0) {
      return res.json([]);
    }

    // 3. Get all videos in those collections
    const videos = await videosDb.find({ collectionId: { $in: collectionIds } }).sort({ createdAt: -1 }) as IVideo[];

    // 4. Attach collectionName to each video
    const mixedVideos = videos.map(vid => ({
      ...vid,
      collectionName: collectionMap.get(vid.collectionId) || 'Unknown Collection'
    }));

    // 5. Filter by type if requested
    const typeFilter = req.query.type as string | undefined;
    let filtered = mixedVideos;
    const parseDuration = (raw: string): number => {
      if (!raw || raw === 'Unknown') return 0;
      const asFloat = parseFloat(raw);
      if (!isNaN(asFloat) && !raw.includes(':')) return asFloat;
      const parts = raw.split(':').map(Number);
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      if (parts.length === 2) return parts[0] * 60 + parts[1];
      return parts[0] || 0;
    };

    if (typeFilter === 'short') {
      filtered = mixedVideos.filter(vid => {
        if (vid.type === 'short') return true;
        const totalSeconds = parseDuration(vid.duration || '');
        return totalSeconds > 0 && totalSeconds <= 60;
      });
    } else if (typeFilter === 'long') {
      filtered = mixedVideos.filter(vid => {
        const totalSeconds = parseDuration(vid.duration || '');
        return totalSeconds > 60;
      });
    }

    const shuffled = filtered.sort(() => 0.5 - Math.random());
    res.json(shuffled);
  } catch (err) {
    console.error(err); res.status(500).json({ error: 'Internal server error.' });
  }
});

// ─── GET /api/content/videos/:videoId ─────────────────────────────────────────
router.get('/videos/:videoId', async (req: AuthRequest, res: Response) => {
  try {
    const video = await videosDb.findOne({ _id: req.params.videoId }) as IVideo;
    if (!video) {
      res.status(404).json({ error: 'Video not found.' });
      return;
    }

    const collection = await collectionsDb.findOne({ _id: video.collectionId }) as ICollection;
    if (!collection || !hasFolderAccess(req, collection.folderId)) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    res.json({ ...video, collectionName: collection.name });
  } catch (err) {
    console.error(err); res.status(500).json({ error: 'Internal server error.' });
  }
});

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// ─── GET /api/content/stream/:videoId ─────────────────────────────────────────
router.get('/stream/:videoId', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const video = await videosDb.findOne({ _id: req.params.videoId }) as IVideo;
    if (!video) {
      res.status(404).send('Video not found.');
      return;
    }

    const collection = await collectionsDb.findOne({ _id: video.collectionId }) as ICollection;

    // Increment view count
    await videosDb.update({ _id: req.params.videoId }, { $inc: { viewCount: 1 } });

    if (!collection || !hasFolderAccess(req, collection.folderId)) {
      res.status(403).send('Access denied.');
      return;
    }

    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const videoPath = path.join(__dirname, '..', 'uploads', 'videos', video.filename);
    
    if (!fs.existsSync(videoPath)) {
      res.status(404).send('Video file not found on disk.');
      return;
    }

    const stat = fs.statSync(videoPath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = (end - start) + 1;
      const file = fs.createReadStream(videoPath, { start, end });
      const head = {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': 'video/mp4',
      };
      res.writeHead(206, head);
      file.pipe(res);
    } else {
      const head = {
        'Content-Length': fileSize,
        'Content-Type': 'video/mp4',
      };
      res.writeHead(200, head);
      fs.createReadStream(videoPath).pipe(res);
    }
  } catch (err) {
    res.status(500).send('Internal server error.');
  }
});

// GET /api/content/trending - videos sorted by viewCount
router.get('/trending', async (req: AuthRequest, res: Response) => {
  try {
    const allVideos = await videosDb.find({}).sort({ viewCount: -1 }) as IVideo[];

    const accessibleVideos: any[] = [];
    const collectionCache = new Map();

    for (const video of allVideos) {
      let collection = collectionCache.get(video.collectionId);
      if (!collection) {
        collection = await collectionsDb.findOne({ _id: video.collectionId }) as ICollection;
        if (collection) collectionCache.set(video.collectionId, collection);
      }
      if (collection && hasFolderAccess(req, collection.folderId)) {
        accessibleVideos.push({
          ...video,
          collectionName: collection.name,
          viewCount: video.viewCount || 0,
        });
      }
      if (accessibleVideos.length >= 50) break;
    }

    res.json(accessibleVideos);
  } catch (err) {
    console.error(err); res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── POST /api/content/collections/:id/follow ─────────────────────────────────
router.post('/collections/:id/follow', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const collectionId = req.params.id;
    const userId = req.user?._id; console.log('Follow Route! userId:', userId, 'collectionId:', collectionId);
    
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const collection = await collectionsDb.findOne({ _id: collectionId });
    if (!collection) {
      res.status(404).json({ error: 'Collection not found' });
      return;
    }

    // Fetch user and update array in memory
    const user = await usersDb.findOne({ _id: userId });
    const followedCollections = Array.isArray(user?.followedCollections) ? user.followedCollections : [];
    if (!followedCollections.includes(collectionId)) {
      followedCollections.push(collectionId);
      await usersDb.update({ _id: userId }, { $set: { followedCollections } });
    }

    res.json({ success: true, message: 'Collection followed successfully' });
  } catch (err) {
    import('fs').then(fs => fs.writeFileSync('C:\\Users\\ThinkPad\\Documents\\code\\prism\\follow_error.txt', String(err) + '\n' + (err as Error).stack));
    console.error('Follow Error:', err); console.error(err); res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── POST /api/content/collections/:id/unfollow ───────────────────────────────
router.post('/collections/:id/unfollow', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const collectionId = req.params.id;
    const userId = req.user?._id; console.log('Follow Route! userId:', userId, 'collectionId:', collectionId);
    
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    // Fetch user and update array in memory
    const user = await usersDb.findOne({ _id: userId });
    let followedCollections = Array.isArray(user?.followedCollections) ? user.followedCollections : [];
    if (followedCollections.includes(collectionId)) {
      followedCollections = followedCollections.filter((id: string) => id !== collectionId);
      await usersDb.update({ _id: userId }, { $set: { followedCollections } });
    }

    res.json({ success: true, message: 'Collection unfollowed successfully' });
  } catch (err) {
    console.error('Follow Error:', err); console.error(err); res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── GET /api/content/feed ───────────────────────────────────────────────────
router.get('/feed', async (req: AuthRequest, res: Response) => {
  try {
    // 1. Get user's followed collections
    const user = await usersDb.findOne({ _id: req.user?._id }) as any;
    const followedIds: string[] = user?.followedCollections || [];

    if (followedIds.length === 0) {
      return res.json([]);
    }

    // 2. Fetch those collections
    const collections = await collectionsDb.find({ _id: { $in: followedIds } }) as ICollection[];
    
    // Filter out collections in folders the user no longer has access to
    const accessibleCollections = collections.filter(c => hasFolderAccess(req, c.folderId));
    const accessibleCollectionIds = accessibleCollections.map(c => c._id!);
    
    if (accessibleCollectionIds.length === 0) {
      return res.json([]);
    }

    const collectionMap = new Map(accessibleCollections.map(c => [c._id, c.name]));

    // 3. Get videos from these collections
    const videos = await videosDb.find({ collectionId: { $in: accessibleCollectionIds } }).sort({ createdAt: -1 }) as IVideo[];

    // 4. Attach collectionName
    const feedVideos = videos.map(vid => ({
      ...vid,
      collectionName: collectionMap.get(vid.collectionId) || 'Unknown Collection'
    }));

    // Randomize / shuffle the videos
    const shuffled = feedVideos.sort(() => 0.5 - Math.random());

    res.json(shuffled);
  } catch (err) {
    console.error('Follow Error:', err); console.error(err); res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/content/collections/:id (single collection info)
router.get('/collections/:id', async (req: AuthRequest, res: Response) => {
  try {
    const collection = await collectionsDb.findOne({ _id: req.params.id }) as ICollection;
    if (!collection) {
      return res.status(404).json({ error: 'Collection not found' });
    }
    if (!hasFolderAccess(req, collection.folderId)) {
      return res.status(403).json({ error: 'Access denied' });
    }
    res.json(collection);
  } catch (err) {
    console.error(err); res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── GET /api/content/collections/:id/videos ────────────────────────────────
router.get('/collections/:id/videos', async (req: AuthRequest, res: Response) => {
  try {
    const collectionId = req.params.id;
    
    // Check if collection exists and user has access to its folder
    const collection = await collectionsDb.findOne({ _id: collectionId }) as ICollection;
    if (!collection) {
      return res.status(404).json({ error: 'Collection not found' });
    }
    
    if (!hasFolderAccess(req, collection.folderId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const videos = await videosDb.find({ collectionId }).sort({ createdAt: 1 }) as IVideo[];
    
    // Attach collectionName
    const videosWithColName = videos.map(vid => ({
      ...vid,
      collectionName: collection.name
    }));

    res.json(videosWithColName);
  } catch (err) {
    console.error('Follow Error:', err); console.error(err); res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── GET /api/content/followed-collections ────────────────────────────────────
router.get('/followed-collections', async (req: AuthRequest, res: Response) => {
  try {
    const user = await usersDb.findOne({ _id: req.user?._id }) as any;
    const followedIds: string[] = user?.followedCollections || [];

    if (followedIds.length === 0) {
      return res.json([]);
    }

    const collections = await collectionsDb.find({ _id: { $in: followedIds } }) as ICollection[];
    
    // Filter out collections in folders the user no longer has access to
    const accessibleCollections = collections.filter(c => hasFolderAccess(req, c.folderId));
    
    // We only need basic info for the sidebar
    const formattedCollections = accessibleCollections.map(c => ({
      _id: c._id,
      name: c.name,
      folderId: c.folderId
    }));

    res.json(formattedCollections);
  } catch (err) {
    console.error('Follow Error:', err); console.error(err); res.status(500).json({ error: 'Internal server error' });
  }
});


  // --- WATCH HISTORY ---
  router.post('/history/:videoId', async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user!._id!;
      const videoId = req.params.videoId;
      
      const existing = await watchHistoryDb.findOne({ userId, videoId }) as IWatchHistory;
      if (existing) {
        await watchHistoryDb.update({ _id: existing._id }, { $set: { watchedAt: new Date() } });
      } else {
        await watchHistoryDb.insert({
          userId,
          videoId,
          watchedAt: new Date()
        });
      }
      res.json({ success: true });
    } catch (err) {
      console.error(err); res.status(500).json({ error: 'Internal server error' });
    }
  });

  router.get('/history', async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user!._id!;
      const history = await watchHistoryDb.find({ userId }).sort({ watchedAt: -1 }) as IWatchHistory[];
      
      if (history.length === 0) return res.json([]);
      
      const videoIds = history.map(h => h.videoId);
      const videos = await videosDb.find({ _id: { $in: videoIds } }) as IVideo[];
      
      // Need collections to check access and get collectionName
      const collectionIds = [...new Set(videos.map(v => v.collectionId))];
      const collections = await collectionsDb.find({ _id: { $in: collectionIds } }) as ICollection[];
      const collectionMap = new Map(collections.map(c => [c._id, c]));
      
      const result: any[] = [];
      const seenVideoIds = new Set();
      for (const h of history) {
        if (seenVideoIds.has(h.videoId)) continue;
        seenVideoIds.add(h.videoId);
        
        const video = videos.find(v => v._id === h.videoId);
        if (!video) continue;
        
        const col = collectionMap.get(video.collectionId);
        if (col && hasFolderAccess(req, col.folderId)) {
          result.push({
            ...video,
            collectionName: col.name,
            watchedAt: h.watchedAt
          });
        }
      }
      
      res.json(result);
    } catch (err) {
      console.error(err); res.status(500).json({ error: 'Internal server error' });
    }
  });

  // --- WATCH LATER ---
  router.post('/watch-later/:videoId', async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user!._id!;
      const videoId = req.params.videoId;
      
      const user = await usersDb.findOne({ _id: userId }) as IUser;
      const watchLater = user.watchLater || [];
      
      if (!watchLater.includes(videoId)) {
        watchLater.push(videoId);
        await usersDb.update({ _id: userId }, { $set: { watchLater } });
      }
      res.json({ success: true, watchLater });
    } catch (err) {
      console.error(err); res.status(500).json({ error: 'Internal server error' });
    }
  });

  router.delete('/watch-later/:videoId', async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user!._id!;
      const videoId = req.params.videoId;
      
      const user = await usersDb.findOne({ _id: userId }) as IUser;
      if (user.watchLater) {
        const watchLater = user.watchLater.filter(id => id !== videoId);
        await usersDb.update({ _id: userId }, { $set: { watchLater } });
        res.json({ success: true, watchLater });
      } else {
        res.json({ success: true, watchLater: [] });
      }
    } catch (err) {
      console.error(err); res.status(500).json({ error: 'Internal server error' });
    }
  });

  router.get('/watch-later', async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user!._id!;
      const user = await usersDb.findOne({ _id: userId }) as IUser;
      const watchLaterIds = user.watchLater || [];
      
      if (watchLaterIds.length === 0) return res.json([]);
      
      const videos = await videosDb.find({ _id: { $in: watchLaterIds } }) as IVideo[];
      
      const collectionIds = [...new Set(videos.map(v => v.collectionId))];
      const collections = await collectionsDb.find({ _id: { $in: collectionIds } }) as ICollection[];
      const collectionMap = new Map(collections.map(c => [c._id, c]));
      
      const result: any[] = [];
      
      // Keep original watchLater order (which is insertion order, oldest first. We might want newest first, so we reverse)
      for (const vidId of [...watchLaterIds].reverse()) {
        const video = videos.find(v => v._id === vidId);
        if (!video) continue;
        
        const col = collectionMap.get(video.collectionId);
        if (col && hasFolderAccess(req, col.folderId)) {
          result.push({
            ...video,
            collectionName: col.name
          });
        }
      }
      
      res.json(result);
    } catch (err) {
      console.error(err); res.status(500).json({ error: 'Internal server error' });
    }
  });


// ─── PATCH /api/content/videos/:id/metadata ─── Update video metadata (duration, etc) from frontend
router.patch('/videos/:id/metadata', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { duration } = req.body;
    
    if (!duration) {
      res.status(400).json({ error: 'Duration is required.' });
      return;
    }
    
    const video = await videosDb.findOne({ _id: id });
    if (!video) {
      res.status(404).json({ error: 'Video not found.' });
      return;
    }
    
    // Only update if duration is still Unknown
    if (video.duration === 'Unknown' || video.duration === '') {
      await videosDb.update({ _id: id }, { $set: { duration: String(duration) } });
    }
    
    res.json({ success: true });
  } catch (err) {
    console.error('Error updating video metadata:', err);
    console.error(err); res.status(500).json({ error: 'Internal server error.' });
  }
});


// ─── GET /api/content/thumbnail/:id ─── Generate & serve a thumbnail for a video
router.get('/thumbnail/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const video = await videosDb.findOne({ _id: id });
    if (!video) {
      res.status(404).json({ error: 'Video not found.' });
      return;
    }
    
    // Check user access
    const user = (req as any).user;
    const collection = await collectionsDb.findOne({ _id: video.collectionId });
    if (!collection) {
      res.status(404).json({ error: 'Collection not found.' });
      return;
    }
    
    const folder = await foldersDb.findOne({ _id: collection.folderId });
    if (!folder) {
      res.status(404).json({ error: 'Folder not found.' });
      return;
    }
    
    if (user.role !== 'admin' && (!user.accessibleFolders || !user.accessibleFolders.includes(folder._id))) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    
    const videoPath = path.join(__dirname, '..', 'uploads', 'videos', video.filename);
    if (!fs.existsSync(videoPath)) {
      res.status(404).json({ error: 'Video file not found.' });
      return;
    }
    
    // Redirect to stream endpoint — the frontend will handle thumbnail extraction via canvas
    res.json({ streamUrl: `/api/content/stream/${id}`, videoId: id });
  } catch (err) {
    console.error('Error generating thumbnail:', err);
    console.error(err); res.status(500).json({ error: 'Internal server error.' });
  }
});

// ─── POST /api/content/videos/:id/thumbnail ─── Save a base64 thumbnail uploaded from the frontend
router.post('/videos/:id/thumbnail', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { thumbnailData } = req.body;
    
    if (!thumbnailData) {
      res.status(400).json({ error: 'Thumbnail data is required.' });
      return;
    }
    
    const video = await videosDb.findOne({ _id: id });
    if (!video) {
      res.status(404).json({ error: 'Video not found.' });
      return;
    }
    
    // Only save if no thumbnail yet
    if (!video.thumbnailUrl) {
      const thumbDir = path.join(__dirname, '..', 'uploads', 'thumbnails');
      if (!fs.existsSync(thumbDir)) {
        fs.mkdirSync(thumbDir, { recursive: true });
      }
      
      const thumbFilename = `thumb_${id}.jpg`;
      const thumbPath = path.join(thumbDir, thumbFilename);
      
      // Remove data URL prefix
      const base64Data = thumbnailData.replace(/^data:image\/\w+;base64,/, '');
      fs.writeFileSync(thumbPath, Buffer.from(base64Data, 'base64'));
      
      const thumbnailUrl = `/uploads/thumbnails/${thumbFilename}`;
      await videosDb.update({ _id: id }, { $set: { thumbnailUrl } });
      
      res.json({ success: true, thumbnailUrl });
    } else {
      res.json({ success: true, thumbnailUrl: video.thumbnailUrl });
    }
  } catch (err) {
    console.error('Error saving thumbnail:', err);
    console.error(err); res.status(500).json({ error: 'Internal server error.' });
  }
});

export default router;
