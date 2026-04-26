let students = JSON.parse(localStorage.getItem('neoAttendance')) || [];
let currentFilter = 'all';
let pendingDeleteId = null;
let editingStudentId = null;

// Fungsi cek gambar & placeholder (object-fit contain sudah di CSS, tetap proporsional)
function initLogoFallback(imgElement, placeholderId) {
    const img = imgElement;
    const placeholderDiv = document.getElementById(placeholderId);
    if (!img || !placeholderDiv) return;
    function checkImageValid() {
        if (img.naturalWidth > 0 && img.complete && img.naturalWidth !== 0) {
            img.style.display = 'block';
            placeholderDiv.style.display = 'none';
        } else {
            img.style.display = 'none';
            placeholderDiv.style.display = 'flex';
        }
    }
    if (img.complete) {
        checkImageValid();
    } else {
        img.onload = () => {
            img.style.display = 'block';
            placeholderDiv.style.display = 'none';
        };
        img.onerror = () => {
            img.style.display = 'none';
            placeholderDiv.style.display = 'flex';
        };
    }
}

// Inisialisasi 3 logo agar gambar proporsional & tidak terpotong
const univImg = document.getElementById('univLogo');
const fakultasImg = document.getElementById('fakultasLogo');
const kelasImg = document.getElementById('kelasLogo');
initLogoFallback(univImg, 'univPlaceholder');
initLogoFallback(fakultasImg, 'fakultasPlaceholder');
initLogoFallback(kelasImg, 'kelasPlaceholder');

// Efek particles
function createParticles() {
    const container = document.getElementById('particles');
    for (let i=0; i<55; i++) {
        const p = document.createElement('div');
        p.classList.add('particle');
        let size = Math.random() * 5 + 2;
        p.style.width = `${size}px`;
        p.style.height = `${size}px`;
        p.style.left = `${Math.random() * 100}%`;
        p.style.animationDelay = `${Math.random() * 20}s`;
        p.style.animationDuration = `${Math.random() * 12 + 8}s`;
        container.appendChild(p);
    }
}

function showToast(msg, type = 'success') {
    const toast = document.createElement('div');
    toast.style.cssText = `position:fixed; bottom:25px; right:25px; background:${type === 'success' ? '#10b981' : '#ef4444'}; color:white; padding:12px 24px; border-radius:40px; z-index:1200; font-weight:500; backdrop-filter:blur(4px); box-shadow:0 8px 20px rgba(0,0,0,0.3); animation:slideInRight 0.2s ease; font-size:0.85rem;`;
    toast.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-triangle'}"></i> ${msg}`;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 300); }, 2800);
}

function updateStats() {
    const total = students.length;
    const present = students.filter(s => s.status === 'Hadir').length;
    const percent = total ? ((present / total) * 100).toFixed(1) : 0;
    document.getElementById('totalCount').textContent = total;
    document.getElementById('presentCount').textContent = present;
    document.getElementById('avgPercent').textContent = `${percent}%`;
}

function escapeHtml(str) { if(!str) return ''; return str.replace(/[&<>]/g, m => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;' }[m])); }

function renderList() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    let filtered = [...students];
    if (currentFilter !== 'all') filtered = filtered.filter(s => s.status === currentFilter);
    if (searchTerm) filtered = filtered.filter(s => s.name.toLowerCase().includes(searchTerm) || s.nim.toLowerCase().includes(searchTerm));
    const container = document.getElementById('studentList');
    if (filtered.length === 0) {
        container.innerHTML = `<div class="empty-modern"><i class="fas fa-user-slash"></i><p>Tidak ada mahasiswa sesuai filter</p></div>`;
        return;
    }
    container.innerHTML = filtered.map((s, idx) => {
        let statusClass = '';
        if (s.status === 'Hadir') statusClass = 'hadir';
        else if (s.status === 'Izin') statusClass = 'izin';
        else if (s.status === 'Sakit') statusClass = 'sakit';
        else statusClass = 'alpha';
        return `<div class="student-card" style="animation: cardAppear 0.2s ease backwards; animation-delay: ${idx * 0.03}s">
                    <div class="card-header">
                        <div>
                            <div class="student-name-modern">${escapeHtml(s.name)}</div>
                            <div class="student-nim-modern">${escapeHtml(s.nim)} | ${escapeHtml(s.major)}</div>
                        </div>
                        <span class="badge-status badge-${statusClass}">${s.status}</span>
                    </div>
                    <div class="card-actions">
                        <button class="action-btn btn-hadir" onclick="updateStatus('${s.id}', 'Hadir')"><i class="fas fa-check-circle"></i> Hadir</button>
                        <button class="action-btn btn-izin" onclick="updateStatus('${s.id}', 'Izin')"><i class="fas fa-clock"></i> Izin</button>
                        <button class="action-btn btn-sakit" onclick="updateStatus('${s.id}', 'Sakit')"><i class="fas fa-thermometer-half"></i> Sakit</button>
                        <button class="action-btn btn-edit" onclick="openEditModal('${s.id}')"><i class="fas fa-edit"></i> Edit</button>
                        <button class="action-btn btn-delete" onclick="confirmDelete('${s.id}', '${escapeHtml(s.name)}')"><i class="fas fa-trash"></i></button>
                    </div>
                </div>`;
    }).join('');
    updateStats();
}

window.updateStatus = (id, newStatus) => {
    const student = students.find(s => s.id === id);
    if (student) {
        student.status = newStatus;
        localStorage.setItem('neoAttendance', JSON.stringify(students));
        renderList();
        showToast(`Status ${student.name} => ${newStatus}`, 'success');
    }
};

window.confirmDelete = (id, name) => {
    pendingDeleteId = id;
    document.getElementById('deleteMessage').innerHTML = `Hapus mahasiswa <strong>${escapeHtml(name)}</strong> ?`;
    document.getElementById('deleteModal').style.display = 'flex';
};

function deleteStudent() {
    if (pendingDeleteId) {
        const index = students.findIndex(s => s.id === pendingDeleteId);
        if (index !== -1) {
            const deleted = students[index];
            students.splice(index, 1);
            localStorage.setItem('neoAttendance', JSON.stringify(students));
            renderList();
            showToast(`Mahasiswa ${deleted.name} dihapus`, 'success');
        }
        pendingDeleteId = null;
        document.getElementById('deleteModal').style.display = 'none';
    }
}

window.openEditModal = (id) => {
    const student = students.find(s => s.id === id);
    if (student) {
        editingStudentId = id;
        document.getElementById('editName').value = student.name;
        document.getElementById('editNim').value = student.nim;
        document.getElementById('editMajor').value = student.major;
        document.getElementById('editModal').style.display = 'flex';
    }
};

function saveEditStudent() {
    if (!editingStudentId) return;
    const newName = document.getElementById('editName').value.trim();
    const newNim = document.getElementById('editNim').value.trim();
    const newMajor = document.getElementById('editMajor').value;
    if (!newName || !newNim) { showToast('Nama dan NIM wajib diisi!', 'error'); return; }
    const nimConflict = students.some(s => s.nim === newNim && s.id !== editingStudentId);
    if (nimConflict) { showToast('NIM sudah digunakan mahasiswa lain!', 'error'); return; }
    const target = students.find(s => s.id === editingStudentId);
    if (target) {
        target.name = newName;
        target.nim = newNim;
        target.major = newMajor;
        localStorage.setItem('neoAttendance', JSON.stringify(students));
        renderList();
        showToast(`Data mahasiswa berhasil diperbarui`, 'success');
    }
    closeEditModal();
}

function closeEditModal() {
    document.getElementById('editModal').style.display = 'none';
    editingStudentId = null;
}

// Event Listeners
document.getElementById('studentForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('studentName').value.trim();
    const nim = document.getElementById('studentNim').value.trim();
    const major = document.getElementById('studentMajor').value;
    if (!name || !nim) return showToast('Lengkapi semua field!', 'error');
    if (students.some(s => s.nim === nim)) return showToast('NIM sudah terdaftar!', 'error');
    const newStudent = {
        id: Date.now().toString(),
        name: name,
        nim: nim,
        major: major,
        status: 'Alpha',
        created: new Date().toISOString()
    };
    students.push(newStudent);
    localStorage.setItem('neoAttendance', JSON.stringify(students));
    renderList();
    document.getElementById('studentForm').reset();
    showToast(`Mahasiswa ${name} berhasil ditambahkan`, 'success');
});

// Filter & search
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        renderList();
    });
});

document.getElementById('searchInput').addEventListener('input', () => renderList());
document.getElementById('confirmDelete').addEventListener('click', deleteStudent);
document.getElementById('cancelDelete').addEventListener('click', () => { document.getElementById('deleteModal').style.display = 'none'; pendingDeleteId = null; });
document.getElementById('saveEditBtn').addEventListener('click', saveEditStudent);
document.getElementById('cancelEditBtn').addEventListener('click', closeEditModal);

window.addEventListener('click', (e) => {
    if (e.target === document.getElementById('deleteModal')) { document.getElementById('deleteModal').style.display = 'none'; pendingDeleteId = null; }
    if (e.target === document.getElementById('editModal')) closeEditModal();
});

// Initialize
createParticles();
renderList();