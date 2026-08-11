const express = require('express');
const ServiceRequest = require('./ServiceRequest');
const ClassApplication = require('./ClassApplication');
const TeamApplication = require('./TeamApplication');

const router = express.Router();

const TYPE_MAP = [
  { prefix: 'VSR', Model: ServiceRequest, label: 'Service Request' },
  { prefix: 'VCA', Model: ClassApplication, label: 'Class Application' },
  { prefix: 'VTA', Model: TeamApplication, label: 'Team Application' },
];

// GET /api/status/:applicationId — public, no auth, no personal info returned.
router.get('/:applicationId', async (req, res, next) => {
  try {
    const id = req.params.applicationId.trim().toUpperCase();
    const match = TYPE_MAP.find((t) => id.startsWith(t.prefix));
    if (!match) return res.status(404).json({ message: 'No application found with that ID.' });

    const doc = await match.Model.findOne({ applicationId: id });
    if (!doc) return res.status(404).json({ message: 'No application found with that ID.' });

    res.json({
      applicationId: doc.applicationId,
      type: match.label,
      status: doc.status,
      appliedDate: doc.createdAt,
      lastUpdated: doc.updatedAt,
    });
  } catch (err) { next(err); }
});

module.exports = router;
