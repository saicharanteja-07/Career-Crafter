const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  userEmail: { type: String, required: true },
  jobId: { type: Number, required: true },
  jobTitle: { type: String, required: true },
  appliedDate: { type: Date, default: Date.now },
  status: { type: String, default: 'Pending' }
}, { timestamps: true });

module.exports = mongoose.model('Application', applicationSchema);
