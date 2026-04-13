const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  jobId: { type: Number, required: true, unique: true },
  title: { type: String, required: true },
  company: { type: String, required: true },
  type: { type: String, required: true },
  location: { type: String, required: true },
  salary: { type: String, required: true },
  salaryMin: { type: Number, required: true },
  description: { type: String, required: true },
  experience: { type: String, required: true },
  postedDate: { type: String, required: true },
  requirements: [String],
  benefits: [String]
}, { timestamps: true });

module.exports = mongoose.model('Job', jobSchema);
