require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const authRoutes = require('./routes/auth');
const jobsRoutes = require('./routes/jobs');
const applicationsRoutes = require('./routes/applications');
const resumeRoutes = require('./routes/resume');
const Job = require('./models/job');
const User = require('./models/user');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/carrercrafter';

mongoose.set('strictQuery', false);

const seedJobs = async () => {
  const count = await Job.countDocuments();
  if (count > 0) return;

  const jobs = [
    {
      jobId: 1,
      title: 'Frontend Developer',
      company: 'PixelWave',
      type: 'Full-time',
      location: 'Hyderabad, India',
      salary: '95,000 - 110,000',
      salaryMin: 95000,
      description: 'Build beautiful web experiences using modern HTML, CSS, and JavaScript.',
      experience: '2+ years',
      postedDate: '2 days ago',
      requirements: ['Strong JavaScript skills', 'Experience with responsive design', 'Familiarity with version control systems'],
      benefits: ['Remote-friendly', 'Flexible hours', 'Health benefits']
    },
    {
      jobId: 2,
      title: 'Product Designer',
      company: 'BrightLeap',
      type: 'Contract',
      location: 'New Delhi, India',
      salary: '80,000 - 1,000,000',
      salaryMin: 80000,
      description: 'Design product flows, interfaces, and user experiences for fast-growing SaaS teams.',
      experience: '3+ years',
      postedDate: '4 days ago',
      requirements: ['Strong portfolio of design work', 'Experience with Figma or Sketch', 'Collaboration with product teams'],
      benefits: ['Competitive pay', 'Team retreats', 'Professional development']
    },
    {
      jobId: 3,
      title: 'Backend Engineer',
      company: 'DataNest',
      type: 'Full-time',
      location: 'Mumbai, India',
      salary: '110,000 - 130,000',
      salaryMin: 110000,
      description: 'Design and maintain scalable APIs, microservices, and database systems.',
      experience: '4+ years',
      postedDate: '1 week ago',
      requirements: ['Knowledge of RESTful APIs', 'Database design experience', 'Cloud deployment experience'],
      benefits: ['Health insurance', 'Stock options', 'Generous PTO']
    },
    {
      jobId: 4,
      title: 'UX Researcher',
      company: 'HumanIQ',
      type: 'Part-time',
      location: 'Hyderabad, India',
      salary: '60,000 - 75,000',
      salaryMin: 60000,
      description: 'Conduct interviews, usability tests, and research to strengthen product decisions.',
      experience: '2+ years',
      postedDate: '3 days ago',
      requirements: ['Experience with user research', 'Strong communication skills', 'Ability to present findings clearly'],
      benefits: ['Flexible schedule', 'Creative team', 'Learning stipend']
    },
    {
      jobId: 5,
      title: 'QA Engineer',
      company: 'TestGrid',
      type: 'Full-time',
      location: 'Gujarat, India',
      salary: '85,000 - 100,000',
      salaryMin: 85000,
      description: 'Write automated tests, perform manual QA, and help launch stable product releases.',
      experience: '2+ years',
      postedDate: '5 days ago',
      requirements: ['Test planning and execution', 'Automation framework knowledge', 'Attention to detail'],
      benefits: ['Remote role', 'Health coverage', 'Paid training']
    },
    {
      jobId: 6,
      title: 'Customer Success Manager',
      company: 'GrowthPulse',
      type: 'Full-time',
      location: 'Bangalore, India',
      salary: '72,000 - 88,000',
      salaryMin: 72000,
      description: 'Support enterprise customers, manage onboarding, and drive product adoption.',
      experience: '3+ years',
      postedDate: '6 days ago',
      requirements: ['Customer-facing experience', 'Strong communication', 'Problem-solving mindset'],
      benefits: ['Office perks', 'Career coaching', 'Team events']
    }
  ];
  await Job.insertMany(jobs);
};

const seedDemoUser = async () => {
  const existing = await User.findOne({ email: 'demo@example.com' });
  if (existing) return;

  const bcrypt = require('bcryptjs');
  const hashed = await bcrypt.hash('demo123', 10);
  await User.create({ name: 'Demo User', email: 'demo@example.com', password: hashed });
};

mongoose
  .connect(MONGO_URI)
  .then(async () => {
    console.log('MongoDB connected');
    await seedJobs();
    await seedDemoUser();
  })
  .catch(err => console.error('MongoDB connection error:', err));

app.use(cors());
app.use(express.json());

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}
app.use('/uploads', express.static(uploadDir));

app.use(express.static(path.join(__dirname)));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/pages/:page', (req, res) => {
  const page = req.params.page;
  if (!page.match(/^[a-z0-9\-]+\.html$/)) {
    return res.status(400).send('Invalid page');
  }
  res.sendFile(path.join(__dirname, 'pages', page));
});

app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobsRoutes);
app.use('/api/applications', applicationsRoutes);
app.use('/api/resume', resumeRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
