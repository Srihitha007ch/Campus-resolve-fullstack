// --- State Management ---
let currentUser = null;
let complaints = [];

// DOM Elements
const sections = {
    splash: document.getElementById('splash-screen'),
    auth: document.getElementById('auth-screen'),
    app: document.getElementById('app-container'),
    dashboard: document.getElementById('dashboard-screen'),
    adminDashboard: document.getElementById('admin-dashboard-screen'),
    newComplaint: document.getElementById('new-complaint-screen'),
    complaintDetails: document.getElementById('complaint-details-screen')
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', async () => {
    await fetchComplaints();
    
    // Splash screen logic
    setTimeout(() => {
        sections.splash.classList.add('hidden');
        checkAuth();
    }, 2000);

    setupEventListeners();
});

async function fetchComplaints() {
    try {
        const response = await fetch('/api/complaints');
        if (response.ok) {
            complaints = await response.json();
        } else {
            console.error("Failed to fetch complaints");
            complaints = [];
        }
    } catch (e) {
        console.error("Error connecting to backend:", e);
        complaints = [];
    }
}

function generateId() {
    return Math.random().toString(36).substr(2, 9).toUpperCase();
}

// --- Navigation / Routing ---
function navigateTo(screenId) {
    // Hide all view sections
    document.querySelectorAll('.view-section').forEach(el => {
        if(el.id !== 'splash-screen') el.classList.add('hidden');
    });

    // Show the requested section
    if (sections[screenId.replace('-screen', '')]) {
        sections[screenId.replace('-screen', '')].classList.remove('hidden');
    } else {
        document.getElementById(screenId).classList.remove('hidden');
    }
    
    // Refresh data based on screen
    if (screenId === 'dashboard-screen') {
        renderStudentDashboard();
    } else if (screenId === 'admin-dashboard-screen') {
        renderAdminDashboard();
    }
}

function goBackToDashboard() {
    if (currentUser.role === 'admin') {
        navigateTo('admin-dashboard-screen');
    } else {
        navigateTo('dashboard-screen');
    }
}

// --- Authentication ---
function checkAuth() {
    const storedUser = localStorage.getItem('cr_user');
    if (storedUser) {
        currentUser = JSON.parse(storedUser);
        loginSuccess();
    } else {
        sections.auth.classList.remove('hidden');
    }
}

function setupEventListeners() {
    // Auth Toggles
    document.getElementById('toggle-to-register').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('login-form').classList.add('hidden');
        document.getElementById('register-form').classList.remove('hidden');
        document.getElementById('auth-title').textContent = "Create Account";
        document.getElementById('auth-subtitle').textContent = "Join the campus community";
    });

    document.getElementById('toggle-to-login').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('register-form').classList.add('hidden');
        document.getElementById('login-form').classList.remove('hidden');
        document.getElementById('auth-title').textContent = "Welcome Back";
        document.getElementById('auth-subtitle').textContent = "Sign in to continue";
    });

    // Login Form Submit
    document.getElementById('login-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const role = document.getElementById('login-role').value;
        
        // Special Admin Logic
        if (email === 'gnu24et102357@gnuindia.org') {
            currentUser = { email, name: "Super Admin", role: "admin", dept: "All" };
        } else {
            currentUser = { email, name: email.split('@')[0], role, dept: "CSE" };
        }
        
        localStorage.setItem('cr_user', JSON.stringify(currentUser));
        loginSuccess();
        showNotification("Logged in successfully", "success");
    });

    // Register Form Submit
    document.getElementById('register-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('reg-email').value;
        const errorMsg = document.getElementById('email-error');
        
        // Validation
        if (!email.endsWith('@gnuindia.org')) {
            errorMsg.classList.remove('hidden');
            return;
        }
        errorMsg.classList.add('hidden');

        const role = document.getElementById('reg-role').value;
        const name = document.getElementById('reg-name').value;
        let dept = "";
        
        if (role === 'student') {
            dept = document.getElementById('reg-dept-student').value;
        } else {
            dept = document.getElementById('reg-dept-faculty').value;
        }

        currentUser = { email, name, role, dept };
        localStorage.setItem('cr_user', JSON.stringify(currentUser));
        loginSuccess();
        showNotification("Account created successfully", "success");
    });

    // Logout
    document.getElementById('logout-btn').addEventListener('click', () => {
        localStorage.removeItem('cr_user');
        currentUser = null;
        sections.app.classList.add('hidden');
        sections.auth.classList.remove('hidden');
        document.getElementById('login-form').reset();
    });

    // Profile Modal
    document.getElementById('nav-profile-trigger').addEventListener('click', () => {
        if (!currentUser) return;
        
        // Populate Data
        document.getElementById('profile-name').textContent = currentUser.name;
        document.getElementById('profile-email').textContent = currentUser.email;
        document.getElementById('profile-role').textContent = currentUser.role;
        document.getElementById('profile-dept').textContent = currentUser.dept;
        document.getElementById('profile-avatar').textContent = currentUser.name.charAt(0).toUpperCase();

        document.getElementById('profile-modal').classList.remove('hidden');
    });

    document.getElementById('close-profile-btn').addEventListener('click', () => {
        document.getElementById('profile-modal').classList.add('hidden');
    });

    // Close modal on outside click
    document.getElementById('profile-modal').addEventListener('click', (e) => {
        if (e.target.id === 'profile-modal') {
            document.getElementById('profile-modal').classList.add('hidden');
        }
    });

    // New Complaint Category Selection
    document.querySelectorAll('.category-card').forEach(card => {
        card.addEventListener('click', () => {
            document.querySelectorAll('.category-card').forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            document.getElementById('selected-category').value = card.dataset.category;
        });
    });

    // New Complaint Submit
    document.getElementById('new-complaint-form').addEventListener('submit', handleNewComplaint);
    
    // Star Rating
    document.querySelectorAll('.star-rating i').forEach(star => {
        star.addEventListener('click', (e) => {
            const val = parseInt(e.target.dataset.val);
            document.querySelectorAll('.star-rating i').forEach(s => {
                if (parseInt(s.dataset.val) <= val) {
                    s.classList.remove('far');
                    s.classList.add('fas', 'active');
                } else {
                    s.classList.remove('fas', 'active');
                    s.classList.add('far');
                }
            });
            document.querySelector('.star-rating').dataset.currentVal = val;
        });
    });
}

function toggleRoleFields() {
    const role = document.getElementById('reg-role').value;
    if (role === 'student') {
        document.getElementById('student-fields').classList.remove('hidden');
        document.getElementById('faculty-fields').classList.add('hidden');
    } else {
        document.getElementById('student-fields').classList.add('hidden');
        document.getElementById('faculty-fields').classList.remove('hidden');
    }
}

function loginSuccess() {
    sections.auth.classList.add('hidden');
    sections.app.classList.remove('hidden');
    
    // Update Navbar
    document.getElementById('nav-user-name').textContent = currentUser.name;
    document.getElementById('nav-user-role').textContent = currentUser.role;
    document.getElementById('nav-avatar').textContent = currentUser.name.charAt(0).toUpperCase();

    if (currentUser.role === 'admin') {
        navigateTo('admin-dashboard-screen');
    } else {
        navigateTo('dashboard-screen');
    }
}

// --- Dashboards ---

function getVisibleComplaints() {
    if (currentUser.role === 'admin') {
        return complaints;
    } else if (currentUser.role === 'faculty') {
        // Faculty sees their department's complaints
        return complaints.filter(c => c.category === currentUser.dept);
    } else {
        // Student sees only their own
        return complaints.filter(c => c.userId === currentUser.email);
    }
}

function renderStudentDashboard() {
    const visible = getVisibleComplaints();
    
    // Stats
    document.getElementById('stat-pending').textContent = visible.filter(c => c.status === 'Pending').length;
    document.getElementById('stat-progress').textContent = visible.filter(c => c.status === 'In Progress').length;
    document.getElementById('stat-resolved').textContent = visible.filter(c => c.status === 'Resolved').length;

    const list = document.getElementById('user-complaints-list');
    list.innerHTML = '';

    if (visible.length === 0) {
        list.innerHTML = '<p class="text-muted">No complaints found. Click New Complaint to start.</p>';
        return;
    }

    visible.sort((a,b) => new Date(b.date) - new Date(a.date)).forEach(c => {
        list.appendChild(createComplaintCard(c));
    });
}

function renderAdminDashboard() {
    // Stats
    const total = complaints.length;
    const resolved = complaints.filter(c => c.status === 'Resolved').length;
    const rate = total === 0 ? 0 : Math.round((resolved / total) * 100);
    const actionReq = complaints.filter(c => c.status === 'Pending').length;

    document.getElementById('admin-stat-total').textContent = total;
    document.getElementById('admin-stat-rate').textContent = rate + '%';
    document.getElementById('admin-stat-action').textContent = actionReq;

    renderAdminComplaints();
}

function renderAdminComplaints() {
    const statusFilter = document.getElementById('admin-filter-status').value;
    const catFilter = document.getElementById('admin-filter-category').value;

    let filtered = complaints;
    if (statusFilter !== 'all') filtered = filtered.filter(c => c.status === statusFilter);
    if (catFilter !== 'all') filtered = filtered.filter(c => c.category === catFilter);

    const list = document.getElementById('admin-complaints-list');
    list.innerHTML = '';

    if (filtered.length === 0) {
        list.innerHTML = '<p class="text-muted text-center p-6 glass-panel">No complaints match criteria.</p>';
        return;
    }

    filtered.sort((a,b) => new Date(b.date) - new Date(a.date)).forEach(c => {
        list.appendChild(createAdminComplaintRow(c));
    });
}

function createComplaintCard(c) {
    const div = document.createElement('div');
    div.className = 'complaint-card glass-panel';
    div.style.borderLeftColor = getStatusColor(c.status);
    div.onclick = () => viewComplaint(c.id);

    const dateStr = new Date(c.date).toLocaleDateString();

    div.innerHTML = `
        <div class="card-header">
            <span class="badge badge-${c.status.toLowerCase().replace(' ', '')}">${c.status}</span>
            <span class="text-xs text-muted">${dateStr}</span>
        </div>
        <h3 class="card-title">${c.title}</h3>
        <p class="card-desc">${c.desc}</p>
        <div class="card-footer mt-4 border-t border-gray-800 pt-3">
            <span><i class="fas fa-tag"></i> ${c.category}</span>
            <span>#${c.id}</span>
        </div>
    `;
    return div;
}

function createAdminComplaintRow(c) {
    const div = document.createElement('div');
    div.className = 'complaint-card glass-panel flex-between';
    div.style.borderLeftColor = getStatusColor(c.status);
    
    const dateStr = new Date(c.date).toLocaleDateString();
    const reporter = c.anonymous ? "Anonymous Student" : c.userId;

    div.innerHTML = `
        <div class="flex-1">
            <div class="flex items-center gap-3 mb-2">
                <span class="badge badge-${c.status.toLowerCase().replace(' ', '')}">${c.status}</span>
                <span class="text-xs text-muted">${dateStr}</span>
                <span class="text-xs bg-darker px-2 py-1 rounded"><i class="fas fa-tag"></i> ${c.category}</span>
            </div>
            <h3 class="card-title text-lg mb-1">${c.title}</h3>
            <p class="text-sm text-muted">Reporter: ${reporter}</p>
        </div>
        <div class="ml-4">
            <button class="btn btn-outline btn-sm" onclick="viewComplaint('${c.id}')">View Details</button>
        </div>
    `;
    return div;
}

function getStatusColor(status) {
    if (status === 'Pending') return 'var(--warning-yellow)';
    if (status === 'In Progress') return '#A78BFA'; // Purple
    if (status === 'Resolved') return 'var(--success-green)';
    return 'transparent';
}

// --- New Complaint ---
async function handleNewComplaint(e) {
    e.preventDefault();
    const category = document.getElementById('selected-category').value;
    if (!category) {
        showNotification("Please select a category", "error");
        return;
    }

    const title = document.getElementById('complaint-title').value;
    const desc = document.getElementById('complaint-desc').value;
    const anonymous = document.getElementById('complaint-anonymous').checked;
    
    // Handle mock file
    const fileInput = document.getElementById('complaint-file');
    const hasFile = fileInput.files.length > 0;

    const newC = {
        id: generateId(),
        title,
        desc,
        category,
        status: "Pending",
        date: new Date().toISOString(),
        userId: currentUser.email,
        anonymous,
        hasAttachment: hasFile
    };

    try {
        const response = await fetch('/api/complaints', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newC)
        });

        if (response.ok) {
            await fetchComplaints();
            document.getElementById('new-complaint-form').reset();
            document.querySelectorAll('.category-card').forEach(c => c.classList.remove('selected'));
            showNotification("Complaint submitted successfully!", "success");
            goBackToDashboard();
        } else {
            showNotification("Failed to submit complaint", "error");
        }
    } catch (e) {
        showNotification("Connection error", "error");
    }
}

// --- Complaint Details ---
let currentViewComplaintId = null;

function viewComplaint(id) {
    currentViewComplaintId = id;
    const c = complaints.find(x => x.id === id);
    if (!c) return;

    // Populate Data
    document.getElementById('details-id').textContent = `ID: #${c.id}`;
    document.getElementById('details-date').textContent = new Date(c.date).toLocaleString();
    document.getElementById('details-title').textContent = c.title;
    document.getElementById('details-category').textContent = c.category;
    document.getElementById('details-desc').textContent = c.desc;
    
    const badge = document.getElementById('details-status-badge');
    badge.className = `badge badge-${c.status.toLowerCase().replace(' ', '')}`;
    badge.textContent = c.status;

    // Attachment logic
    const attachBox = document.getElementById('details-attachment-box');
    if (c.hasAttachment) {
        attachBox.classList.remove('hidden');
    } else {
        attachBox.classList.add('hidden');
    }

    // Timeline setup
    document.getElementById('tl-date-pending').textContent = new Date(c.date).toLocaleDateString();
    
    document.getElementById('tl-progress').classList.remove('active');
    document.getElementById('tl-resolved').classList.remove('active');
    
    if (c.status === 'In Progress' || c.status === 'Resolved') {
        document.getElementById('tl-progress').classList.add('active');
    }
    if (c.status === 'Resolved') {
        document.getElementById('tl-resolved').classList.add('active');
    }

    // Admin Controls visibility
    const adminControls = document.getElementById('admin-controls');
    if (currentUser.role === 'admin' || currentUser.role === 'faculty') {
        adminControls.classList.remove('hidden');
        document.getElementById('admin-update-status').value = c.status;
    } else {
        adminControls.classList.add('hidden');
    }

    // Feedback Section
    const feedbackSection = document.getElementById('feedback-section');
    if (c.status === 'Resolved' && currentUser.role === 'student' && currentUser.email === c.userId) {
        feedbackSection.classList.remove('hidden');
        if (c.feedback) {
            // Already gave feedback
            feedbackSection.innerHTML = `<h4 class="text-success"><i class="fas fa-check-circle"></i> Feedback Submitted</h4><p class="text-muted mt-2">${c.feedback.text}</p>`;
        }
    } else {
        feedbackSection.classList.add('hidden');
    }

    navigateTo('complaint-details-screen');
}

async function updateComplaintStatus() {
    const newStatus = document.getElementById('admin-update-status').value;
    
    try {
        const response = await fetch(`/api/complaints/${currentViewComplaintId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
        });

        if (response.ok) {
            await fetchComplaints();
            showNotification("Status updated to " + newStatus, "success");
            viewComplaint(currentViewComplaintId); // refresh view
        } else {
            showNotification("Failed to update status", "error");
        }
    } catch (e) {
        showNotification("Connection error", "error");
    }
}

async function submitFeedback() {
    const text = document.getElementById('feedback-text').value;
    const rating = document.querySelector('.star-rating').dataset.currentVal || 5;
    
    try {
        const response = await fetch(`/api/complaints/${currentViewComplaintId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ feedback: { rating: parseInt(rating), text } })
        });

        if (response.ok) {
            await fetchComplaints();
            showNotification("Feedback submitted. Thank you!", "success");
            viewComplaint(currentViewComplaintId); // refresh
        } else {
            showNotification("Failed to submit feedback", "error");
        }
    } catch (e) {
        showNotification("Connection error", "error");
    }
}

// --- Utils ---
function showNotification(msg, type) {
    const container = document.getElementById('notification-container');
    const notif = document.createElement('div');
    notif.className = 'notification';
    if(type === 'error') {
        notif.style.borderLeftColor = 'var(--error-red)';
    }
    notif.innerHTML = `<div>${msg}</div>`;
    container.appendChild(notif);

    setTimeout(() => {
        notif.style.animation = 'slideInRight 0.3s ease reverse forwards';
        setTimeout(() => notif.remove(), 300);
    }, 3000);
}
