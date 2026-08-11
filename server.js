require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./auth');
const contentRoutes = require('./content');
const applicationRoutes = require('./applications');
const statusRoutes = require('./status');
const adminRoutes = require('./adminRoutes');
const { notFound, errorHandler } = require('./errorHandler');

const app = express();

app.use(cors({ origin: (process.env.CLIENT_ORIGIN || '*').trim(), credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

const globalLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 300 });
app.use('/api', globalLimiter);

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
app.use('/api/auth', authRoutes);
app.use('/api', contentRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/status', statusRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const Admin = require('./Admin');
const Service = require('./Service');
const Course = require('./Course');
const Testimonial = require('./Testimonial');

async function autoSeed() {
  try {
    const email = (process.env.SEED_ADMIN_EMAIL || 'admin@vedit.studio').toLowerCase();
    const existing = await Admin.findOne({ email });
    if (!existing) {
      const passwordHash = await Admin.hashPassword(process.env.SEED_ADMIN_PASSWORD || 'ChangeMe123!');
      await Admin.create({ name: process.env.SEED_ADMIN_NAME || 'Studio Admin', email, passwordHash, role: 'super-admin' });
      console.log(`Auto-seed: created admin account ${email}`);
    }

    if (await Service.countDocuments() === 0) {
      await Service.insertMany([
        { name: 'Video Editing', description: 'Full-length YouTube & brand video edits with pacing, transitions and sound design.', startingPrice: 999 },
        { name: 'Photo Editing', description: 'Retouching, color correction and composite edits for photographers & brands.', startingPrice: 249 },
        { name: 'YouTube Editing', description: 'End-to-end long-form editing tuned for retention and watch time.', startingPrice: 1299 },
        { name: 'Shorts & Reels Editing', description: 'Fast-paced vertical edits with captions, hooks and trending sound sync.', startingPrice: 399 },
        { name: 'Thumbnail Design', description: 'High-CTR thumbnails designed to match your channel branding.', startingPrice: 199 },
        { name: 'Motion Graphics', description: 'Custom titles, lower-thirds and animated overlays for your videos.', startingPrice: 699 },
        { name: 'Color Grading', description: 'Cinematic color grading and correction pass on your existing edit.', startingPrice: 549 },
      ]);
      console.log('Auto-seed: added starter services.');
    }

    if (await Course.countDocuments() === 0) {
      await Course.insertMany([
        { title: 'Beginner Video Editing', description: 'Learn cuts, transitions and export settings from zero.', duration: '4 weeks', level: 'Beginner', price: 1499 },
        { title: 'Advanced Video Editing', description: 'Multicam, sound design, and advanced pacing techniques.', duration: '6 weeks', level: 'Advanced', price: 2999 },
        { title: 'Beginner Photo Editing', description: 'Master the retouching and color-correction basics.', duration: '3 weeks', level: 'Beginner', price: 1199 },
        { title: 'Professional Photoshop', description: 'Compositing, masking and advanced retouch workflows.', duration: '5 weeks', level: 'Advanced', price: 2499 },
        { title: 'Thumbnail Design Masterclass', description: 'Design thumbnails that convert clicks into views.', duration: '2 weeks', level: 'Intermediate', price: 999 },
      ]);
      console.log('Auto-seed: added starter courses.');
    }

    if (await Testimonial.countDocuments() === 0) {
      await Testimonial.insertMany([
        { name: 'Rhea K.', role: 'YouTuber, 80K subs', quote: 'Vedit turned my raw footage into a retention machine — turnaround was faster than promised.' },
        { name: 'Dev Malhotra', role: 'Student, Advanced Editing', quote: 'The class pushed me from basic cuts to a portfolio I actually feel proud of.' },
        { name: 'StudioNine', role: 'Brand client', quote: 'Consistent quality across every batch of Reels — communication was smooth throughout.' },
      ]);
      console.log('Auto-seed: added starter testimonials.');
    }
  } catch (err) {
    console.error('Auto-seed failed (non-fatal):', err.message);
  }
}

mongoose.connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log('MongoDB connected.');
    await autoSeed();
    app.listen(PORT, () => console.log(`Vedit backend running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  });
