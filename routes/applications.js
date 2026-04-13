const express = require('express');
const Application = require('../models/application');
const Job = require('../models/job');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const applications = await Application.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res.json({ applications });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { jobId } = req.body;
    if (!jobId) {
      return res.status(400).json({ message: 'Job ID is required.' });
    }

    const existing = await Application.findOne({ user: req.user._id, jobId });
    if (existing) {
      return res.status(400).json({ message: 'You have already applied for this job.' });
    }

    const job = await Job.findOne({ jobId: Number(jobId) });
    if (!job) {
      return res.status(404).json({ message: 'Job not found.' });
    }

    const application = await Application.create({
      user: req.user._id,
      userEmail: req.user.email,
      jobId: job.jobId,
      jobTitle: job.title,
      appliedDate: new Date(),
      status: 'Pending'
    });

    return res.status(201).json({ application });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
});

router.delete('/:applicationId', async (req, res) => {
  try {
    const application = await Application.findById(req.params.applicationId);
    if (!application) {
      return res.status(404).json({ message: 'Application not found.' });
    }

    if (application.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this application.' });
    }

    await Application.findByIdAndDelete(req.params.applicationId);
    return res.json({ message: 'Application withdrawn.' });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
});

module.exports = router;
