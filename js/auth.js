// ==========================================
// AUTHENTICATION SYSTEM
// ==========================================

function registerUser(email, password) {
    showLoader();
    auth.createUserWithEmailAndPassword(email, password)
        .then((userCredential) => {
            // Save user to Realtime DB
            db.ref('users/' + userCredential.user.uid).set({
                email: email,
                role: 'user', // Default role
                createdAt: Date.now()
            });
            showToast('Registration successful! Welcome operative.');
            setTimeout(() => window.location.href = 'products.html', 1500);
        })
        .catch(error => {
            showToast(error.message, true);
            hideLoader();
        });
}

function loginUser(email, password) {
    showLoader();
    auth.signInWithEmailAndPassword(email, password)
        .then(() => {
            showToast('Login successful!');
            setTimeout(() => window.location.href = 'products.html', 1500);
        })
        .catch(error => {
            showToast(error.message, true);
            hideLoader();
        });
}

function loginWithGoogle() {
    const provider = new firebase.auth.GoogleAuthProvider();
    auth.signInWithPopup(provider)
        .then((result) => {
            // Check if user exists, if not, add to DB
            db.ref('users/' + result.user.uid).once('value').then(snap => {
                if (!snap.exists()) {
                    db.ref('users/' + result.user.uid).set({
                        email: result.user.email,
                        role: 'user',
                        createdAt: Date.now()
                    });
                }
            });
            showToast('Google Login successful!');
            setTimeout(() => window.location.href = 'products.html', 1500);
        })
        .catch(error => {
            showToast(error.message, true);
        });
}

function logoutUser() {
    auth.signOut().then(() => {
        showToast('Logged out.');
        setTimeout(() => window.location.href = 'login.html', 1000);
    });
}

// Auth State Observer
auth.onAuthStateChanged(user => {
    const authBtn = document.getElementById('auth-btn');
    if (user) {
        if (authBtn) {
            authBtn.innerText = 'Logout';
            authBtn.href = '#';
            authBtn.onclick = (e) => {
                e.preventDefault();
                logoutUser();
            };
        }
        // Update Profile page if elements exist
        const emailEl = document.getElementById('user-email');
        const uidEl = document.getElementById('user-uid');
        if (emailEl) emailEl.innerText = user.email;
        if (uidEl) uidEl.innerText = 'UID: ' + user.uid;
    } else {
        if (authBtn) {
            authBtn.innerText = 'Login';
            authBtn.href = 'login.html';
        }
        // Protect pages that require login
        const protectedPages = ['payment.html', 'purchases.html', 'profile.html'];
        if (protectedPages.some(page => window.location.href.includes(page))) {
            window.location.href = 'login.html';
        }
    }
});

// ==========================================
// UI UTILITIES (Loader & Toast)
// ==========================================
function showToast(message, isError = false) {
    const toast = document.getElementById('toast') || createToastElement();
    toast.innerText = message;
    toast.style.borderLeftColor = isError ? '#ff0033' : '#0aff00';
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

function createToastElement() {
    const t = document.createElement('div');
    t.id = 'toast';
    t.className = 'toast';
    document.body.appendChild(t);
    return t;
}

let loaderDiv = null;
function showLoader() {
    if (!loaderDiv) {
        loaderDiv = document.createElement('div');
        loaderDiv.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.8);display:flex;justify-content:center;align-items:center;z-index:9998;';
        loaderDiv.innerHTML = '<div style="border:5px solid #333;border-top:5px solid #ff0033;border-radius:50%;width:50px;height:50px;animation:spin 1s linear infinite;"></div><style>@keyframes spin{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}</style>';
        document.body.appendChild(loaderDiv);
    }
    loaderDiv.style.display = 'flex';
}

function hideLoader() {
    if (loaderDiv) loaderDiv.style.display = 'none';
}