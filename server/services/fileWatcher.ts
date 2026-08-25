import chokidar from 'chokidar';
import path from 'path';
import { fileURLToPath } from 'url';
import { videosDb } from '../db/index.js';
import { io } from '../index.js'; // We will export the socket.io instance from index.ts

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const FOLDER_TARGET = path.join(__dirname, '..', '..', 'uploads', 'videos');

export function initSecureFileWatcher() {
  console.log('[Gatekeeper] Mengawasi direktori terisolasi:', FOLDER_TARGET);

  const watcher = chokidar.watch(FOLDER_TARGET, {
    persistent: true,
    ignoreInitial: true,
    depth: 0 // KEAMANAN: Jangan biarkan chokidar membaca sub-folder untuk mencegah Path Traversal
  });

  watcher.on('unlink', async (filePath) => {
    // Sanitasi nama file agar tidak ada path injeksi (Zero Leakage)
    const fileName = path.basename(filePath); 

    try {
      // Find the video in database
      const video = await videosDb.findOne({ filename: fileName });
      
      if (video) {
        // Delete from database
        await videosDb.remove({ _id: video._id }, {});
        console.log('[FILE HILANG] Metadata terhapus otomatis untuk:', fileName);

        // Broadcast sanitized event to clients via Socket.io
        if (io) {
          const sanitizedPayload = {
            status: 'DELETED',
            fileId: video._id
          };
          io.emit('file_deleted', sanitizedPayload);
          console.log('[Gatekeeper] Sinyal aman dikirim ke JSX:', sanitizedPayload);
        }
      }
    } catch (err) {
      console.error('[SYSTEM ERROR] Gagal sinkronisasi penghapusan:', err);
    }
  });

  watcher.on('error', (error) => {
    console.error('[Gatekeeper Error] Chokidar watcher error:', error);
  });
}
