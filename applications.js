const express = require('express');
const { body, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');

const ServiceRequest = require('./ServiceRequest');
const ClassApplication = require('./ClassApplication');
const TeamApplication = require('./TeamApplication');
const { generateApplicationId } = require('./generateId');
const { sendDiscordNotification } = require('./discordWebhook');
const { sendConfirmationEmail } = require('./sendEmail');

const router = express.Router();

const submitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 15,
  message: { message: 'Too many submissions from this IP. Please try again later.' },
});

async function withUniqueId(type, Model) {
  // Guards against the astronomically unlikely nanoid collision.
  let id;
  for (let i = 0; i < 5; i++) {
    id = generateApplicationId(type);
    // eslint-disable-next-line no-await-in-loop
    const exists = await Model.exists({ applicationId: id });
    if (!exists) return id;
  }
  throw new Error('Could not generate a unique application ID. Please try again.');
}

// ===================== SERVICE REQUEST =====================
router.post('/service', submitLimiter, [
  body('fullName').trim().notEmpty().withMessage('Full name is required.'),
  body('email').isEmail().withMessage('Valid email is required.'),
  body('discordUsername').trim().notEmpty().withMessage('Discord username is required.'),
  body('country').trim().notEmpty().withMessage('Country is required.'),
  body('projectType').isIn(['Video', 'Photo']).withMessage('Project type must be Video or Photo.'),
  body('projectDescription').trim().notEmpty().withMessage('Project description is required.'),
  body('deadline').notEmpty().withMessage('Deadline is required.'),
  body('budget').trim().notEmpty().withMessage('Budget is required.'),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

    const applicationId = await withUniqueId('service', ServiceRequest);
    const doc = await ServiceRequest.create({ ...req.body, applicationId });

    sendDiscordNotification({
      applicationId, type: 'Service Request', name: doc.fullName, discordUsername: doc.discordUsername,
      email: doc.email, courseOrService: doc.service || doc.projectType, date: new Date().toISOString(),
    });
    sendConfirmationEmail({ to: doc.email, name: doc.fullName, applicationId, type: 'Service Request' });

    res.status(201).json({ applicationId });
  } catch (err) { next(err); }
});

// ===================== CLASS APPLICATION =====================
router.post('/class', submitLimiter, [
  body('fullName').trim().notEmpty().withMessage('Full name is required.'),
  body('age').isInt({ min: 10, max: 100 }).withMessage('Valid age is required.'),
  body('email').isEmail().withMessage('Valid email is required.'),
  body('discordUsername').trim().notEmpty().withMessage('Discord username is required.'),
  body('country').trim().notEmpty().withMessage('Country is required.'),
  body('timeZone').trim().notEmpty().withMessage('Time zone is required.'),
  body('course').isIn(['Video Editing', 'Photo Editing', 'Both']).withMessage('Invalid course selection.'),
  body('skillLevel').isIn(['Beginner', 'Intermediate', 'Advanced']).withMessage('Invalid skill level.'),
  body('motivation').trim().notEmpty().withMessage('Please tell us why you want to learn.'),
  body('hasDevice').isIn(['Yes', 'No']).withMessage('Please answer the device question.'),
  body('hasEditedBefore').isIn(['Yes', 'No']).withMessage('Please answer the editing experience question.'),
  body('agreesToRules').custom((v) => v === true || v === 'true').withMessage('You must agree to the rules.'),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

    const applicationId = await withUniqueId('class', ClassApplication);
    const doc = await ClassApplication.create({
      ...req.body,
      agreesToRules: req.body.agreesToRules === true || req.body.agreesToRules === 'true',
      applicationId,
    });

    sendDiscordNotification({
      applicationId, type: 'Class Application', name: doc.fullName, discordUsername: doc.discordUsername,
      email: doc.email, courseOrService: doc.course, date: new Date().toISOString(),
    });
    sendConfirmationEmail({ to: doc.email, name: doc.fullName, applicationId, type: 'Class Application' });

    res.status(201).json({ applicationId });
  } catch (err) { next(err); }
});

// ===================== TEAM APPLICATION =====================
router.post('/team', submitLimiter, [
  body('fullName').trim().notEmpty().withMessage('Full name is required.'),
  body('age').isInt({ min: 14, max: 100 }).withMessage('Valid age is required.'),
  body('discordUsername').trim().notEmpty().withMessage('Discord username is required.'),
  body('email').isEmail().withMessage('Valid email is required.'),
  body('country').trim().notEmpty().withMessage('Country is required.'),
  body('experience').trim().notEmpty().withMessage('Experience is required.'),
  body('portfolio').trim().notEmpty().withMessage('Portfolio link is required.'),
  body('specialization').isIn(['Video Editor', 'Photo Editor', 'Thumbnail Designer', 'Motion Designer']).withMessage('Invalid specialization.'),
  body('availability').trim().notEmpty().withMessage('Availability is required.'),
  body('whyHireYou').trim().notEmpty().withMessage('Please tell us why we should hire you.'),
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

    const applicationId = await withUniqueId('team', TeamApplication);
    const doc = await TeamApplication.create({ ...req.body, applicationId });

    sendDiscordNotification({
      applicationId, type: 'Team Application', name: doc.fullName, discordUsername: doc.discordUsername,
      email: doc.email, courseOrService: doc.specialization, date: new Date().toISOString(),
    });
    sendConfirmationEmail({ to: doc.email, name: doc.fullName, applicationId, type: 'Team Application' });

    res.status(201).json({ applicationId });
  } catch (err) { next(err); }
});

module.exports = router;
