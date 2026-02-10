// Configuration
const CORRECT_PIN = "2212"; // Simple client-side PIN

// Login Function
function login(event) {
    event.preventDefault();
    const pinInput = document.getElementById('pin-input');
    const errorMessage = document.getElementById('error-message');
    const enteredPin = pinInput.value;

    if (enteredPin === CORRECT_PIN) {
        // success
        sessionStorage.setItem('isAuthenticated', 'true');
        window.location.href = 'dashboard.html';
    } else {
        // error
        errorMessage.classList.remove('hidden');
        pinInput.value = '';
        pinInput.focus();
    }
}

// Check Authentication (for dashboard)
function checkAuth() {
    const isAuth = sessionStorage.getItem('isAuthenticated');
    if (isAuth !== 'true') {
        // Redirect to login if not authenticated
        window.location.href = 'index.html';
    }
}

// Logout Function
function logout() {
    sessionStorage.removeItem('isAuthenticated');
    window.location.href = 'index.html';
}

// DB Configuration
const DB_NAME = "PersonalVaultDB";
const STORE_NAME = "documents";
const DB_VERSION = 1;

let db;

// Initialize IndexedDB
function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = (event) => {
            console.error("Database error:", event.target.error);
            reject("Database error");
        };

        request.onsuccess = (event) => {
            db = event.target.result;
            if (window.location.pathname.includes('dashboard.html')) {
                loadDocuments();
            }
            resolve(db);
        };

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: "id", autoIncrement: true });
            }
        };
    });
}

// Function to save file
function saveFile(file) {
    if (!db) return;

    const transaction = db.transaction([STORE_NAME], "readwrite");
    const store = transaction.objectStore(STORE_NAME);

    const doc = {
        name: file.name,
        type: file.type,
        date: new Date().toLocaleDateString(),
        data: file
    };

    const request = store.add(doc);

    request.onsuccess = () => {
        loadDocuments();
    };

    request.onerror = (e) => {
        console.error("Error saving file:", e.target.error);
        alert("Failed to save file. Check storage limits.");
    };
}

// Function to load and render documents
function loadDocuments() {
    if (!db) return;

    const transaction = db.transaction([STORE_NAME], "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = (event) => {
        const docs = event.target.result;
        renderDocuments(docs);
    };
}

function renderDocuments(docs) {
    const grid = document.getElementById('doc-grid');
    const emptyState = document.getElementById('empty-state');
    
    // Clear current grid keeping empty state element
    grid.innerHTML = '';
    grid.appendChild(emptyState);

    if (docs.length === 0) {
        emptyState.classList.remove('hidden');
        return;
    } else {
        emptyState.classList.add('hidden');
    }

    // Reverse to show newest first
    docs.reverse().forEach(doc => {
        const card = document.createElement('div');
        card.className = 'doc-card';
        
        // Create URL for blob
        const url = URL.createObjectURL(doc.data);

        card.innerHTML = `
            <div class="icon">📄</div>
            <div class="info">
                <h3>${doc.name}</h3>
                <p>Added: ${doc.date}</p>
            </div>
            <div class="actions" style="display:flex; flex-direction:column; gap:8px; align-items:flex-end;">
                <a href="${url}" class="download-btn" download="${doc.name}">Download</a>
                <button onclick="deleteDocument(${doc.id})" style="background:none; border:none; color:var(--error-color); cursor:pointer; font-size:12px; padding:0;">Delete</button>
            </div>
        `;
        grid.appendChild(card);
    });
}

function deleteDocument(id) {
    if (!confirm('Are you sure you want to delete this document?')) return;

    const transaction = db.transaction([STORE_NAME], "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    store.delete(id);

    transaction.oncomplete = () => {
        loadDocuments();
    };
}


// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    initDB(); // Init DB on every page load to be ready

    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', login);
    }

    const fileInput = document.getElementById('file-upload');
    if (fileInput) {
        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                saveFile(e.target.files[0]);
                // Reset input
                e.target.value = '';
            }
        });
    }
});
