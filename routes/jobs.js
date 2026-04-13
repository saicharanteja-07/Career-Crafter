const express = require('express');
const Job = require('../models/job');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { search = '', type = 'all', minSalary = '', location = '', limit } = req.query;
    const filter = {};

    if (search) {
      const regex = new RegExp(search, 'i');
      filter.$or = [
        { title: regex },
        { company: regex },
        { location: regex },
        { type: regex }
      ];
    }

    if (type && type !== 'all') {
      filter.type = type;
    }

    if (location) {
      filter.location = new RegExp(location, 'i');
    }

    if (minSalary) {
      filter.salaryMin = { $gte: Number(minSalary) || 0 };
    }

    const query = Job.find(filter).sort({ jobId: 1 });
    if (limit) {
      query.limit(Number(limit));
    }

    const jobs = await query.exec();
    return res.json({ jobs });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const job = await Job.findOne({ jobId: Number(req.params.id) });
    if (!job) {
      return res.status(404).json({ message: 'Job not found.' });
    }
    return res.json({ job });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
});

module.exports = router;
