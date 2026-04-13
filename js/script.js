const API_BASE_URL = 'http://localhost:5000/api';
const STORAGE_TOKEN = 'cc_token';

function getToken() {
    return localStorage.getItem(STORAGE_TOKEN);
}

function setToken(token) {
    localStorage.setItem(STORAGE_TOKEN, token);
}

function removeToken() {
    localStorage.removeItem(STORAGE_TOKEN);
}

async function apiFetch(endpoint, options = {}) {
    const headers = options.headers || {};
    if (getToken()) {
        headers['Authorization'] = `Bearer ${getToken()}`;
    }

    const init = {
        ...options,
        headers,
    };

    if (init.body && !(init.body instanceof FormData) && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
        init.body = JSON.stringify(init.body);
    }

    const response = await fetch(API_BASE_URL + endpoint, init);
    const data = await response.json().catch(() => null);
    if (!response.ok) {
        const message = data?.message || 'Request failed';
        throw new Error(message);
    }
    return data;
}

function initializeApp() {
    checkUserLogin();
    setupEventListeners();

    const path = window.location.pathname;
    if (path.includes('/pages/job-details.html') || path.endsWith('job-details.html')) {
        loadJobDetails();
    } else if (path.includes('/pages/dashboard.html') || path.endsWith('dashboard.html')) {
        loadDashboard();
    } else if (path.includes('/pages/jobs.html') || path.endsWith('jobs.html')) {
        loadJobsPage();
    } else if (path.endsWith('index.html') || path.endsWith('/') || path === '') {
        loadFeaturedJobs();
    }
}

function checkUserLogin() {
    const navAuth = document.getElementById('authNav');
    if (!navAuth) return;

    const basePath = getPageBasePath();
    if (getToken()) {
        navAuth.innerHTML = `
            <a href="#" onclick="logout(); return false;" class="nav-link login-btn">Logout</a>
        `;
    } else {
        navAuth.innerHTML = `
            <a href="${basePath}login.html" class="nav-link">Login</a>
            <a href="${basePath}register.html" class="nav-link login-btn">Sign Up</a>
        `;
    }
}

function setupEventListeners() {
    const hamburger = document.getElementById('hamburger');
    const navMenu = document.getElementById('navMenu');

    if (hamburger) {
        hamburger.addEventListener('click', () => {
            hamburger.classList.toggle('active');
            navMenu.classList.toggle('active');
        });
    }

    if (navMenu) {
        navMenu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                hamburger?.classList.remove('active');
                navMenu?.classList.remove('active');
            });
        });
    }
}

async function loadFeaturedJobs() {
    const featuredContainer = document.getElementById('featuredJobs');
    if (!featuredContainer) return;
    try {
        const response = await apiFetch('/jobs?limit=6');
        featuredContainer.innerHTML = '';
        response.jobs.forEach(job => {
            const jobCard = createJobCard(job);
            featuredContainer.appendChild(jobCard);
        });
    } catch (err) {
        featuredContainer.innerHTML = '<p style="color: var(--text-light);">Unable to load featured jobs.</p>';
        console.error(err);
    }
}

function createJobCard(job) {
    const card = document.createElement('div');
    card.className = 'job-card';
    card.innerHTML = `
        <div class="job-card-header">
            <div>
                <div class="job-company">${job.company}</div>
                <div class="job-title">${job.title}</div>
            </div>
            <span class="job-badge">${job.type}</span>
        </div>
        <div class="job-location">?? ${job.location}</div>
        <div class="job-salary">${job.salary}</div>
        <div class="job-description">${job.description}</div>
        <div class="job-tags">
            <span class="job-tag">${job.experience}</span>
        </div>
        <div class="job-footer">
            <span class="job-date">${job.postedDate}</span>
            <button class="view-details-btn" onclick="viewJobDetails(${job.jobId})">View Details</button>
        </div>
    `;
    return card;
}

function getPageBasePath() {
    return window.location.pathname.includes('/pages/') ? '' : 'pages/';
}

function searchJobs() {
    const searchQuery = document.getElementById('heroSearch')?.value || '';
    const basePath = getPageBasePath();
    window.location.href = `${basePath}jobs.html?search=${encodeURIComponent(searchQuery)}`;
}

async function register(event) {
    event.preventDefault();

    const name = document.getElementById('registerName')?.value.trim();
    const email = document.getElementById('registerEmail')?.value.trim().toLowerCase();
    const password = document.getElementById('registerPassword')?.value;
    const confirmPassword = document.getElementById('confirmPassword')?.value;

    if (!name || !email || !password || !confirmPassword) {
        alert('Please fill all fields.');
        return;
    }
    if (password !== confirmPassword) {
        alert('Passwords do not match.');
        return;
    }
    if (password.length < 6) {
        alert('Password must be at least 6 characters.');
        return;
    }

    try {
        await apiFetch('/auth/register', {
            method: 'POST',
            body: { name, email, password }
        });
        alert('Registration successful! Please login.');
        window.location.href = 'login.html';
    } catch (err) {
        alert(err.message);
    }
}

async function login(event) {
    event.preventDefault();

    const email = document.getElementById('loginEmail')?.value.trim().toLowerCase();
    const password = document.getElementById('loginPassword')?.value;
    if (!email || !password) {
        alert('Please enter email and password.');
        return;
    }

    try {
        const response = await apiFetch('/auth/login', {
            method: 'POST',
            body: { email, password }
        });
        setToken(response.token);
        alert('Login successful!');
        window.location.href = 'dashboard.html';
    } catch (err) {
        alert(err.message);
    }
}

function logout() {
    removeToken();
    const rootPath = window.location.pathname.includes('/pages/') ? '../index.html' : 'index.html';
    window.location.href = rootPath;
}

function viewJobDetails(jobId) {
    const inPagesFolder = window.location.pathname.includes('/pages/');
    const target = inPagesFolder ? `job-details.html?id=${jobId}` : `pages/job-details.html?id=${jobId}`;
    window.location.href = target;
}

async function loadJobDetails() {
    const urlParams = new URLSearchParams(window.location.search);
    const jobId = parseInt(urlParams.get('id'), 10);

    const container = document.querySelector('.job-detail-container');
    if (!container || !jobId) {
        if (container) container.innerHTML = '<p>Job not found.</p>';
        return;
    }

    try {
        const response = await apiFetch(`/jobs/${jobId}`);
        const job = response.job;
        container.innerHTML = `
            <div class="job-detail-header">
                <h1 class="job-detail-title">${job.title}</h1>
                <div class="job-detail-meta">
                    <span>?? ${job.company}</span>
                    <span>?? ${job.location}</span>
                    <span>?? ${job.salary}</span>
                    <span>? ${job.type}</span>
                    <span>?? ${job.experience}</span>
                </div>
            </div>
            <div class="job-detail-section">
                <h3>About the Role</h3>
                <p>${job.description}</p>
            </div>
            <div class="job-detail-section">
                <h3>Requirements</h3>
                <ul class="requirements-list">
                    ${job.requirements.map(req => `<li>${req}</li>`).join('')}
                </ul>
            </div>
            <div class="job-detail-section">
                <h3>What We Offer</h3>
                <ul class="requirements-list">
                    ${job.benefits.map(benefit => `<li>${benefit}</li>`).join('')}
                </ul>
            </div>
            <button class="apply-btn" id="applyBtn" onclick="applyForJob(${job.jobId})">Apply Now</button>
        `;
        checkApplicationStatus(job.jobId);
    } catch (err) {
        container.innerHTML = `<p style="color: var(--text-light);">${err.message || 'Unable to load job details.'}</p>`;
    }
}

async function checkApplicationStatus(jobId) {
    if (!getToken()) return;
    try {
        const response = await apiFetch('/applications');
        const hasApplied = response.applications.some(app => app.jobId === jobId);
        const applyBtn = document.getElementById('applyBtn');
        if (hasApplied && applyBtn) {
            applyBtn.textContent = 'Already Applied';
            applyBtn.disabled = true;
        }
    } catch (err) {
        console.error(err);
    }
}

async function applyForJob(jobId) {
    if (!getToken()) {
        alert('Please login to apply for jobs.');
        window.location.href = 'login.html';
        return;
    }

    try {
        await apiFetch('/applications', {
            method: 'POST',
            body: { jobId }
        });
        alert('Your application has been submitted.');
        const dashboardPath = window.location.pathname.includes('/pages/') ? 'dashboard.html' : 'pages/dashboard.html';
        window.location.href = dashboardPath;
    } catch (err) {
        alert(err.message);
    }
}

async function openEditProfile() {
    if (!getToken()) {
        const loginPath = window.location.pathname.includes('/pages/') ? 'login.html' : 'pages/login.html';
        window.location.href = loginPath;
        return;
    }

    try {
        const response = await apiFetch('/auth/me');
        const user = response.user;
        const section = document.getElementById('profileEditSection');
        if (!section) return;
        document.getElementById('profileName').value = user.name;
        document.getElementById('profileEmail').value = user.email;
        document.getElementById('profilePassword').value = '';
        document.getElementById('profileConfirmPassword').value = '';
        section.style.display = 'block';
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
        removeToken();
        window.location.href = 'login.html';
    }
}

function hideEditProfile() {
    const section = document.getElementById('profileEditSection');
    if (section) section.style.display = 'none';
}

async function saveProfileChanges(event) {
    event.preventDefault();

    const name = document.getElementById('profileName')?.value.trim();
    const email = document.getElementById('profileEmail')?.value.trim().toLowerCase();
    const password = document.getElementById('profilePassword')?.value;
    const confirmPassword = document.getElementById('profileConfirmPassword')?.value;

    if (!name || !email) {
        alert('Please enter both name and email.');
        return;
    }
    if (password && password !== confirmPassword) {
        alert('New password and confirm password must match.');
        return;
    }

    try {
        const response = await apiFetch('/auth/profile', {
            method: 'PUT',
            body: { name, email, password }
        });
        setToken(response.token);
        alert('Profile updated successfully.');
        hideEditProfile();
        loadDashboard();
    } catch (err) {
        alert(err.message);
    }
}

async function openResumeUpload() {
    if (!getToken()) {
        const loginPath = window.location.pathname.includes('/pages/') ? 'login.html' : 'pages/login.html';
        window.location.href = loginPath;
        return;
    }
    try {
        const response = await apiFetch('/resume');
        const section = document.getElementById('resumeUploadSection');
        const statusText = document.getElementById('resumeFileName');
        if (!section || !statusText) return;
        statusText.textContent = response.resumeFileName ? `Current file: ${response.resumeFileName}` : 'No resume selected yet.';
        section.style.display = 'block';
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
        removeToken();
        window.location.href = 'login.html';
    }
}

function hideResumeUpload() {
    const section = document.getElementById('resumeUploadSection');
    if (section) section.style.display = 'none';
}

async function saveResumeUpload(event) {
    event.preventDefault();
    const fileInput = document.getElementById('resumeFile');
    if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
        alert('Please choose a resume file to upload.');
        return;
    }

    const formData = new FormData();
    formData.append('resume', fileInput.files[0]);

    try {
        await apiFetch('/resume', {
            method: 'POST',
            body: formData
        });
        alert('Resume uploaded successfully.');
        hideResumeUpload();
        loadDashboard();
    } catch (err) {
        alert(err.message);
    }
}

async function loadDashboard() {
    if (!getToken()) {
        window.location.href = 'login.html';
        return;
    }

    try {
        const [authResponse, applicationsResponse, resumeResponse] = await Promise.all([
            apiFetch('/auth/me'),
            apiFetch('/applications'),
            apiFetch('/resume')
        ]);

        const user = authResponse.user;
        const applications = applicationsResponse.applications;
        const resumeFileName = resumeResponse.resumeFileName;

        const userNameElement = document.getElementById('userName');
        const userEmailElement = document.getElementById('userEmail');
        const appliedCountElement = document.getElementById('appliedCount');
        const resumeStatusElement = document.getElementById('resumeStatus');

        if (userNameElement) userNameElement.textContent = user.name;
        if (userEmailElement) userEmailElement.textContent = user.email;
        if (appliedCountElement) appliedCountElement.textContent = applications.length;
        if (resumeStatusElement) resumeStatusElement.textContent = resumeFileName ? `Uploaded Resume: ${resumeFileName}` : 'No resume uploaded yet.';

        loadApplications(applications);
    } catch (err) {
        removeToken();
        window.location.href = 'login.html';
    }
}

function loadApplications(applications = []) {
    const tbody = document.querySelector('.applications-table tbody');
    if (!tbody) return;
    if (applications.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; padding: 30px;">
                    You haven't applied for any jobs yet. <a href="jobs.html">Browse Jobs</a>
                </td>
            </tr>
        `;
        return;
    }
    tbody.innerHTML = applications.map((app, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${app.jobTitle}</td>
            <td>${new Date(app.appliedDate).toLocaleDateString()}</td>
            <td><span class="status-badge status-${app.status.toLowerCase()}">${app.status}</span></td>
            <td><button class="unapply-btn" onclick="unapplyJob('${app._id}')" style="padding: 8px 16px; background-color: #dc2626; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 14px;">Unapply</button></td>
        </tr>
    `).join('');
}

async function unapplyJob(applicationId) {
    if (!confirm('Are you sure you want to withdraw this application?')) {
        return;
    }

    try {
        await apiFetch(`/applications/${applicationId}`, {
            method: 'DELETE'
        });
        alert('Application withdrawn successfully.');
        loadDashboard();
    } catch (err) {
        alert(err.message);
    }
}

async function loadJobsPage() {
    const urlParams = new URLSearchParams(window.location.search);
    const searchQuery = urlParams.get('search') || '';
    const searchInput = document.getElementById('searchQuery');
    if (searchInput) searchInput.value = searchQuery;
    await loadJobsList(searchQuery);
}

async function loadJobsList(searchQuery = '', filters = {}) {
    const jobsContainer = document.getElementById('jobsList');
    if (!jobsContainer) return;

    const query = [];
    if (searchQuery) query.push(`search=${encodeURIComponent(searchQuery)}`);
    if (filters.jobType && filters.jobType !== 'all') query.push(`type=${encodeURIComponent(filters.jobType)}`);
    if (filters.minSalary) query.push(`minSalary=${encodeURIComponent(filters.minSalary)}`);
    if (filters.location) query.push(`location=${encodeURIComponent(filters.location)}`);

    try {
        const response = await apiFetch(`/jobs?${query.join('&')}`);
        const jobs = response.jobs || [];
        if (jobs.length === 0) {
            jobsContainer.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text-light);">No jobs found matching your criteria.</p>';
            return;
        }
        jobsContainer.innerHTML = '';
        jobs.forEach(job => jobsContainer.appendChild(createJobCard(job)));
    } catch (err) {
        jobsContainer.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text-light);">Unable to load jobs.</p>';
        console.error(err);
    }
}

function applyJobsFilter() {
    const jobType = document.getElementById('filterJobType')?.value || 'all';
    const minSalary = document.getElementById('filterSalary')?.value || '';
    const location = document.getElementById('filterLocation')?.value || '';
    const searchQuery = document.getElementById('searchQuery')?.value || '';

    loadJobsList(searchQuery, { jobType, minSalary, location });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
} else {
    initializeApp();
}
