const express = require('express');
const Service = require('./Service');
const Course = require('./Course');
const Testimonial = require('./Testimonial');
const Portfolio = require('./Portfolio');

const router = express.Router();

router.get('/services', async (req, res) => {
  const items = await Service.find().sort({ createdAt: 1 });
  res.json(items);
});

router.get('/courses', async (req, res) => {
  const items = await Course.find().sort({ createdAt: 1 });
  res.json(items);
});

router.get('/testimonials', async (req, res) => {
  const items = await Testimonial.find().sort({ createdAt: -1 });
  res.json(items);
});

router.get('/portfolio', async (req, res) => {
  const items = await Portfolio.find().sort({ createdAt: -1 });
  res.json(items);
});

module.exports = router;
