const express = require('express');
const { requireAuth } = require('./authMiddleware');
const { toCSV } = require('./csv');

const ServiceRequest = require('./ServiceRequest');
const ClassApplication = require('./ClassApplication');
const TeamApplication = require('./TeamApplication');
const Service = require('./Service');
const Course = require('./Course');
const Testimonial = require('./Testimonial');
const Portfolio = require('./Portfolio');

const router = express.Router();
router.use(requireAuth); // everything below requires a valid admin session

// =====================================================================
// APPLICATIONS (service / class / team)
// =====================================================================
const APP_MODELS = { service: ServiceRequest, class: ClassApplication, team: TeamApplication };
const SEARCH_FIELDS = ['fullName', 'email', 'discordUsername', 'applicationId'];

const CSV_COLUMNS = {
  service: [
    { label: 'Application ID', value: (r) => r.applicationId }, { label: 'Full Name', value: (r) => r.fullName },
    { label: 'Email', value: (r) => r.email }, { label: 'Discord', value: (r) => r.discordUsername },
    { label: 'Country', value: (r) => r.country }, { label: 'Project Type', value: (r) => r.projectType },
    { label: 'Service', value: (r) => r.service }, { label: 'Deadline', value: (r) => r.deadline?.toISOString?.() },
    { label: 'Budget', value: (r) => r.budget }, { label: 'Status', value: (r) => r.status },
    { label: 'Applied', value: (r) => r.createdAt?.toISOString?.() },
  ],
  class: [
    { label: 'Application ID', value: (r) => r.applicationId }, { label: 'Full Name', value: (r) => r.fullName },
    { label: 'Age', value: (r) => r.age }, { label: 'Email', value: (r) => r.email },
    { label: 'Discord', value: (r) => r.discordUsername }, { label: 'Country', value: (r) => r.country },
    { label: 'Course', value: (r) => r.course }, { label: 'Skill Level', value: (r) => r.skillLevel },
    { label: 'Status', value: (r) => r.status }, { label: 'Applied', value: (r) => r.createdAt?.toISOString?.() },
  ],
  team: [
    { label: 'Application ID', value: (r) => r.applicationId }, { label: 'Full Name', value: (r) => r.fullName },
    { label: 'Age', value: (r) => r.age }, { label: 'Email', value: (r) => r.email },
    { label: 'Discord', value: (r) => r.discordUsername }, { label: 'Specialization', value: (r) => r.specialization },
    { label: 'Availability', value: (r) => r.availability }, { label: 'Status', value: (r) => r.status },
    { label: 'Applied', value: (r) => r.createdAt?.toISOString?.() },
  ],
};

function getModel(type, res) {
  const Model = APP_MODELS[type];
  if (!Model) { res.status(400).json({ message: `Unknown application type: ${type}` }); return null; }
  return Model;
}

// GET /admin/applications/:type?page=&limit=&search=&status=
router.get('/applications/:type', async (req, res, next) => {
  try {
    const Model = getModel(req.params.type, res);
    if (!Model) return;

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) {
      const rx = new RegExp(req.query.search.trim(), 'i');
      filter.$or = SEARCH_FIELDS.map((f) => ({ [f]: rx }));
    }

    const [items, total] = await Promise.all([
      Model.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Model.countDocuments(filter),
    ]);

    res.json({ items, page, totalPages: Math.max(1, Math.ceil(total / limit)), total });
  } catch (err) { next(err); }
});

// GET /admin/applications/:type/export  (must come before /:id route)
router.get('/applications/:type/export', async (req, res, next) => {
  try {
    const Model = getModel(req.params.type, res);
    if (!Model) return;
    const items = await Model.find().sort({ createdAt: -1 });
    const csv = toCSV(items, CSV_COLUMNS[req.params.type]);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${req.params.type}-applications.csv"`);
    res.send(csv);
  } catch (err) { next(err); }
});

// GET /admin/applications/:type/:id
router.get('/applications/:type/:id', async (req, res, next) => {
  try {
    const Model = getModel(req.params.type, res);
    if (!Model) return;
    const item = await Model.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Application not found.' });
    res.json(item);
  } catch (err) { next(err); }
});

// PUT /admin/applications/:type/:id — update status (and/or other admin-editable fields)
router.put('/applications/:type/:id', async (req, res, next) => {
  try {
    const Model = getModel(req.params.type, res);
    if (!Model) return;

    const allowed = ['status'];
    const updates = {};
    allowed.forEach((k) => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });

    const item = await Model.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ message: 'Application not found.' });
    res.json(item);
  } catch (err) { next(err); }
});

// DELETE /admin/applications/:type/:id
router.delete('/applications/:type/:id', async (req, res, next) => {
  try {
    const Model = getModel(req.params.type, res);
    if (!Model) return;
    const item = await Model.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: 'Application not found.' });
    res.json({ message: 'Deleted.' });
  } catch (err) { next(err); }
});

// =====================================================================
// CONTENT MANAGEMENT (services / courses / testimonials / portfolio)
// =====================================================================
function contentCrud(path, Model) {
  router.post(`/${path}`, async (req, res, next) => {
    try { res.status(201).json(await Model.create(req.body)); } catch (err) { next(err); }
  });
  router.put(`/${path}/:id`, async (req, res, next) => {
    try {
      const item = await Model.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
      if (!item) return res.status(404).json({ message: 'Not found.' });
      res.json(item);
    } catch (err) { next(err); }
  });
  router.delete(`/${path}/:id`, async (req, res, next) => {
    try {
      const item = await Model.findByIdAndDelete(req.params.id);
      if (!item) return res.status(404).json({ message: 'Not found.' });
      res.json({ message: 'Deleted.' });
    } catch (err) { next(err); }
  });
}

contentCrud('services', Service);
contentCrud('courses', Course);
contentCrud('testimonials', Testimonial);
contentCrud('portfolio', Portfolio);

module.exports = router;
