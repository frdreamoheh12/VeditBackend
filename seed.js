// Seeds an initial super-admin account plus starter services/courses.
// Run with: npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const Admin = require('./Admin');
const Service = require('./Service');
const Course = require('./Course');
const Testimonial = require('./Testimonial');

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB for seeding...');

  const email = (process.env.SEED_ADMIN_EMAIL || 'admin@vedit.studio').toLowerCase();
  const existing = await Admin.findOne({ email });
  if (!existing) {
    const passwordHash = await Admin.hashPassword(process.env.SEED_ADMIN_PASSWORD || 'ChangeMe123!');
    await Admin.create({ name: process.env.SEED_ADMIN_NAME || 'Studio Admin', email, passwordHash, role: 'super-admin' });
    console.log(`Created admin: ${email}`);
  } else {
    console.log(`Admin already exists: ${email}`);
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
    console.log('Seeded services.');
  }

  if (await Course.countDocuments() === 0) {
    await Course.insertMany([
      { title: 'Beginner Video Editing', description: 'Learn cuts, transitions and export settings from zero.', duration: '4 weeks', level: 'Beginner', price: 1499 },
      { title: 'Advanced Video Editing', description: 'Multicam, sound design, and advanced pacing techniques.', duration: '6 weeks', level: 'Advanced', price: 2999 },
      { title: 'Beginner Photo Editing', description: 'Master the retouching and color-correction basics.', duration: '3 weeks', level: 'Beginner', price: 1199 },
      { title: 'Professional Photoshop', description: 'Compositing, masking and advanced retouch workflows.', duration: '5 weeks', level: 'Advanced', price: 2499 },
      { title: 'Thumbnail Design Masterclass', description: 'Design thumbnails that convert clicks into views.', duration: '2 weeks', level: 'Intermediate', price: 999 },
    ]);
    console.log('Seeded courses.');
  }

  if (await Testimonial.countDocuments() === 0) {
    await Testimonial.insertMany([
      { name: 'Rhea K.', role: 'YouTuber, 80K subs', quote: 'Vedit turned my raw footage into a retention machine — turnaround was faster than promised.' },
      { name: 'Dev Malhotra', role: 'Student, Advanced Editing', quote: 'The class pushed me from basic cuts to a portfolio I actually feel proud of.' },
      { name: 'StudioNine', role: 'Brand client', quote: 'Consistent quality across every batch of Reels — communication was smooth throughout.' },
    ]);
    console.log('Seeded testimonials.');
  }

  console.log('Seeding complete.');
  await mongoose.disconnect();
}

seed().catch((err) => { console.error(err); process.exit(1); });
