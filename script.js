const SUPABASE_URL = 'https://xxvhmlfcxgctqlnqhumo.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh4dmhtbGZjeGdjdHFsbnFodW1vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcyNjkwOTEsImV4cCI6MjA5Mjg0NTA5MX0.ElPaKjZuDIIkVGaRiA0v1oIwqunSdLeeQn9Xx5dG1HY';

// Initialize Supabase client (use window.supabase to avoid conflict with global)
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const TABLE_NAME = 'students';
let students = [];
let editingId = null
document.addEventListener('DOMContentLoaded', () => {
    fetchStudents();
    document.getElementById('searchInput').addEventListener('input', (e) => {
        filterStudents(e.target.value);
    });
    document.getElementById('modalOverlay').addEventListener('click', (e) => {
        if (e.target === document.getElementById('modalOverlay')) {
            closeModal();
        }
    });
});
async function fetchStudents() {
    try {
        const { data, error } = await supabaseClient
            .from(TABLE_NAME)
            .select('*')
            .order('id', { ascending: true });

        if (error) throw error;

        students = data || [];
        renderStudents(students);
        updateStats();
    } catch (error) {
        console.error('Error fetching students:', error);
        showToast('Error fetching students: ' + error.message, 'error');
    }
}

// ============================================
// RENDER STUDENTS
// ============================================
function renderStudents(data) {
    const tbody = document.getElementById('studentTableBody');
    
    if (data.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6">
                    <div class="empty-state">
                        <span>📚</span>
                        <p>No students found. Add your first student!</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = data.map((student, index) => `
        <tr>
            <td>${index + 1}</td>
            <td><strong>${escapeHtml(student.name)}</strong></td>
            <td>${escapeHtml(student.email)}</td>
            <td>${escapeHtml(student.phone)}</td>
            <td>${escapeHtml(student.course)}</td>
            <td>
                <div class="actions">
                    <button class="action-btn edit-btn" onclick="editStudent(${student.id})" title="Edit">✏️</button>
                    <button class="action-btn delete-btn" onclick="deleteStudent(${student.id})" title="Delete">🗑️</button>
                </div>
            </td>
        </tr>
    `).join('');
}

// ============================================
// UPDATE STATS
// ============================================
function updateStats() {
    document.getElementById('totalStudents').textContent = students.length;
}

// ============================================
// FILTER STUDENTS (Search)
// ============================================
function filterStudents(query) {
    const searchTerm = query.toLowerCase().trim();
    
    if (!searchTerm) {
        renderStudents(students);
        return;
    }

    const filtered = students.filter(student => 
        student.name.toLowerCase().includes(searchTerm) ||
        student.email.toLowerCase().includes(searchTerm) ||
        student.phone.includes(searchTerm) ||
        student.course.toLowerCase().includes(searchTerm)
    );

    renderStudents(filtered);
}

// ============================================
// VALIDATION
// ============================================
function validateForm() {
    let isValid = true;
    const fields = ['name', 'email', 'phone', 'course'];

    // Clear previous error states
    fields.forEach(field => {
        const element = document.getElementById(field);
        const formGroup = element.closest('.form-group');
        element.classList.remove('error');
        formGroup.classList.remove('has-error');
    });

    // Name validation
    const name = document.getElementById('name').value.trim();
    if (!name || name.length < 2) {
        setFieldError('name');
        isValid = false;
    }

    // Email validation
    const email = document.getElementById('email').value.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
        setFieldError('email');
        isValid = false;
    }

    // Phone validation
    const phone = document.getElementById('phone').value.trim();
    const phoneRegex = /^\d{10}$/;
    if (!phone || !phoneRegex.test(phone)) {
        setFieldError('phone');
        isValid = false;
    }

    // Course validation
    const course = document.getElementById('course').value;
    if (!course) {
        setFieldError('course');
        isValid = false;
    }

    return isValid;
}

function setFieldError(fieldId) {
    const element = document.getElementById(fieldId);
    const formGroup = element.closest('.form-group');
    element.classList.add('error');
    formGroup.classList.add('has-error');
}
async function saveStudent() {
    if (!validateForm()) {
        showToast('Please fix the validation errors', 'warning');
        return;
    }

    const studentData = {
        name: document.getElementById('name').value.trim(),
        email: document.getElementById('email').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        course: document.getElementById('course').value
    };

    console.log('Saving student data:', studentData);

    try {
        if (editingId) {
            // Update existing student
            const { data, error } = await supabaseClient
                .from(TABLE_NAME)
                .update(studentData)
                .eq('id', editingId)
                .select();

            if (error) {
                console.error('Update error:', error);
                throw new Error(error.message);
            }
            console.log('Update response:', data);
            showToast('Student updated successfully!', 'success');
        } else {
            // Create new student
            const { data, error } = await supabaseClient
                .from(TABLE_NAME)
                .insert([studentData])
                .select();

            if (error) {
                console.error('Insert error:', error);
                throw new Error(error.message);
            }
            console.log('Insert response:', data);
            showToast('Student added successfully!', 'success');
        }

        closeModal();
        fetchStudents();
    } catch (error) {
        console.error('Error saving student:', error);
        showToast('Error: ' + error.message, 'error');
    }
}
function editStudent(id) {
    const student = students.find(s => s.id === id);
    if (!student) return;

    editingId = id;
    document.getElementById('modalTitle').textContent = 'Edit Student';
    document.getElementById('studentId').value = id;
    document.getElementById('name').value = student.name;
    document.getElementById('email').value = student.email;
    document.getElementById('phone').value = student.phone;
    document.getElementById('course').value = student.course;

    openModal();
}
async function deleteStudent(id) {
    if (!confirm('Are you sure you want to delete this student?')) {
        return;
    }

    try {
        const { error } = await supabaseClient
            .from(TABLE_NAME)
            .delete()
            .eq('id', id);

        if (error) throw error;

        showToast('Student deleted successfully!', 'success');
        fetchStudents();
    } catch (error) {
        console.error('Error deleting student:', error);
        showToast('Error deleting student: ' + error.message, 'error');
    }
}
function openModal() {
    document.getElementById('modalOverlay').classList.add('active');
}

function closeModal() {
    document.getElementById('modalOverlay').classList.remove('active');
    editingId = null;
    document.getElementById('modalTitle').textContent = 'Add Student';
    document.getElementById('studentForm').reset();
    const fields = ['name', 'email', 'phone', 'course'];
    fields.forEach(field => {
        const element = document.getElementById(field);
        const formGroup = element.closest('.form-group');
        element.classList.remove('error');
        formGroup.classList.remove('has-error');
    });
}
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icons = {
        success: '✅',
        error: '❌',
        warning: '⚠️'
    };
    
    toast.innerHTML = `
        <span>${icons[type]}</span>
        ${escapeHtml(message)}
    `;
    
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}