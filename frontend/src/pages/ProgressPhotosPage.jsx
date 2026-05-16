import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Upload, Image, Trash2, Calendar, TrendingUp, X, ZoomIn } from 'lucide-react';
import { workoutAPI } from '../services/api';
import api from '../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export default function ProgressPhotosPage() {
  const [photos, setPhotos]         = useState([]);
  const [loading, setLoading]       = useState(false);
  const [uploading, setUploading]   = useState(false);
  const [lightbox, setLightbox]     = useState(null);
  const [note, setNote]             = useState('');
  const [preview, setPreview]       = useState(null);
  const [file, setFile]             = useState(null);
  const fileRef                     = useRef(null);

  const handleFileSelect = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) {
      toast.error('Image must be under 10MB');
      return;
    }
    setFile(f);
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result);
    reader.readAsDataURL(f);
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('photo', file);
      if (note) formData.append('note', note);

      const { data } = await api.post('/users/progress-photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setPhotos((prev) => [data.photo, ...prev]);
      setFile(null);
      setPreview(null);
      setNote('');
      toast.success('Progress photo uploaded! 📸');
    } catch (_) {
      toast.error('Upload failed — check your Cloudinary config');
    } finally {
      setUploading(false);
    }
  };

  const cancelPreview = () => { setFile(null); setPreview(null); setNote(''); };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-white font-display flex items-center gap-2">
          <Camera size={22} className="text-accent-rose" /> Progress Photos
        </h1>
        <p className="text-slate-400 text-sm mt-0.5">Document your transformation — photos are private and stored securely.</p>
      </motion.div>

      {/* Upload area */}
      {!preview ? (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={() => fileRef.current?.click()}
          className="glass-card p-10 border-2 border-dashed border-white/15 hover:border-primary-500/40 transition-all cursor-pointer text-center group"
        >
          <div className="w-16 h-16 bg-primary-500/15 group-hover:bg-primary-500/25 rounded-2xl flex items-center justify-center mx-auto mb-4 transition-all">
            <Upload size={26} className="text-primary-400" />
          </div>
          <p className="text-white font-semibold mb-1">Upload Progress Photo</p>
          <p className="text-slate-500 text-sm">Click to browse — JPG, PNG, WebP up to 10MB</p>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleFileSelect} />
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-card p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-white font-semibold">Preview</h3>
            <button onClick={cancelPreview} className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-all">
              <X size={16} />
            </button>
          </div>
          <div className="relative overflow-hidden rounded-xl max-h-80 flex items-center justify-center bg-dark-700/60">
            <img src={preview} alt="Preview" className="max-h-80 object-contain w-full" />
          </div>
          <div>
            <label className="text-slate-300 text-sm font-medium mb-1.5 block">Note (optional)</label>
            <input
              type="text"
              placeholder="e.g. Week 4 check-in, feeling stronger!"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="input-dark text-sm"
            />
          </div>
          <div className="flex gap-3">
            <button onClick={cancelPreview} className="btn-ghost flex-1">Cancel</button>
            <button
              onClick={handleUpload}
              disabled={uploading}
              className="btn-primary flex-1 flex items-center justify-center gap-2"
            >
              {uploading
                ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <><Camera size={15} /> Upload</>
              }
            </button>
          </div>
        </motion.div>
      )}

      {/* Info banner */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="p-4 bg-accent-cyan/10 border border-accent-cyan/20 rounded-xl flex items-start gap-3"
      >
        <TrendingUp size={18} className="text-accent-cyan flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-accent-cyan font-semibold text-sm">Track Your Transformation</p>
          <p className="text-slate-400 text-xs mt-0.5">
            Take photos under the same lighting, time of day, and pose each week for the most accurate comparison.
            Front, side, and back shots give the most complete picture.
          </p>
        </div>
      </motion.div>

      {/* Photos grid */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="aspect-square glass-card shimmer rounded-2xl" />)}
        </div>
      ) : photos.length === 0 ? (
        <div className="text-center py-20">
          <Image size={48} className="text-slate-700 mx-auto mb-3" />
          <p className="text-slate-400 font-medium">No progress photos yet</p>
          <p className="text-slate-600 text-sm mt-1">Upload your first photo to start tracking your transformation</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <AnimatePresence>
            {photos.map((photo, i) => (
              <motion.div
                key={photo._id || i}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                className="group relative aspect-square glass-card overflow-hidden rounded-2xl cursor-pointer"
                onClick={() => setLightbox(photo)}
              >
                <img
                  src={photo.url}
                  alt={photo.note || 'Progress photo'}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="absolute bottom-3 left-3 right-3">
                    <p className="text-white text-xs font-semibold">
                      {photo.date ? format(new Date(photo.date), 'MMM d, yyyy') : 'Recent'}
                    </p>
                    {photo.note && <p className="text-slate-300 text-xs mt-0.5 truncate">{photo.note}</p>}
                  </div>
                  <button className="absolute top-2 right-2 p-1.5 bg-white/10 hover:bg-white/20 rounded-lg transition-all">
                    <ZoomIn size={14} className="text-white" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setLightbox(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="relative max-w-2xl w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={lightbox.url}
                alt={lightbox.note}
                className="w-full rounded-2xl object-contain max-h-[80vh]"
              />
              <div className="absolute top-3 right-3">
                <button
                  onClick={() => setLightbox(null)}
                  className="p-2 bg-black/50 hover:bg-black/70 text-white rounded-lg transition-all"
                >
                  <X size={18} />
                </button>
              </div>
              {(lightbox.note || lightbox.date) && (
                <div className="mt-3 p-3 glass-card rounded-xl">
                  {lightbox.note && <p className="text-white text-sm">{lightbox.note}</p>}
                  {lightbox.date && (
                    <p className="text-slate-400 text-xs mt-0.5 flex items-center gap-1">
                      <Calendar size={11} /> {format(new Date(lightbox.date), 'MMMM d, yyyy')}
                    </p>
                  )}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
