/**
 * PrintIQ Application Script
 * Integrated with Firebase Authentication & Firestore
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { 
    getAuth, 
    signInWithEmailAndPassword, 
    onAuthStateChanged, 
    signOut 
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { 
    getFirestore, 
    collection, 
    addDoc, 
    serverTimestamp 
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// --- Firebase Configuration ---
// REPLACE THIS OBJECT with your actual config from Firebase Console
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "your-project-id.firebaseapp.com",
    projectId: "your-project-id",
    storageBucket: "your-project-id.appspot.com",
    messagingSenderId: "your-sender-id",
    appId: "your-app-id"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = "print-iq-v1"; // Unique ID for your artifact storage

document.addEventListener('DOMContentLoaded', () => {
    // --- State Variables ---
    let currentFileName = "";
    let currentUser = null;

    // --- DOM Elements ---
    const loginForm = document.getElementById('login-form');
    const emailInput = document.getElementById('emailInput');
    const passwordInput = document.getElementById('passwordInput');
    const loginBtn = document.getElementById('login-btn');
    const togglePassBtn = document.getElementById('toggle-password-btn');
    const eyeIcon = document.getElementById('eyeIcon');
    const loginErrorBox = document.getElementById('login-error-msg');
    const errorText = document.getElementById('error-text');

    const fileIn = document.getElementById('fileIn');
    const camIn = document.getElementById('camIn');
    const dropZone = document.getElementById('drop-zone');
    const cameraBtn = document.getElementById('camera-btn');
    const signOutBtn = document.getElementById('sign-out-btn');

    const statusIdle = document.getElementById('status-idle');
    const statusReady = document.getElementById('status-ready');
    const statusPaid = document.getElementById('status-paid');
    const statusPrinting = document.getElementById('status-printing');
    const assetNameDisplay = document.getElementById('asset-name');
    const assetNamePaidDisplay = document.getElementById('asset-name-paid');

    const paymentModal = document.getElementById('payment-modal');
    const proceedPaymentBtn = document.getElementById('proceed-payment-btn');
    const payNowBtn = document.getElementById('pay-now-btn');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const clearBufferBtn = document.getElementById('clear-buffer-btn');
    const executePrintBtn = document.getElementById('execute-print-btn');
    const paymentCards = document.querySelectorAll('.payment-method-card');

    // --- Firebase Auth Observer ---
    onAuthStateChanged(auth, (user) => {
        currentUser = user;
        if (user) {
            document.getElementById('login-screen').style.display = 'none';
            document.getElementById('dashboard-screen').style.display = 'block';
            console.log("Logged in as:", user.email);
        } else {
            document.getElementById('login-screen').style.display = 'flex';
            document.getElementById('dashboard-screen').style.display = 'none';
        }
    });

    // --- Authentication Logic ---
    const togglePassword = () => {
        passwordInput.type = passwordInput.type === 'password' ? 'text' : 'password';
        eyeIcon.classList.toggle('fa-eye-slash');
        eyeIcon.classList.toggle('fa-eye');
    };

    const showError = (message) => {
        errorText.innerText = message;
        loginErrorBox.style.display = 'block';
        setTimeout(() => loginErrorBox.style.display = 'none', 5000);
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        const email = emailInput.value.trim();
        const password = passwordInput.value.trim();

        loginBtn.innerHTML = '<i class="fa-solid fa-circle-notch animate-spin mr-3"></i>Verifying...';
        loginBtn.disabled = true;

        try {
            await signInWithEmailAndPassword(auth, email, password);
        } catch (error) {
            showError("Authentication Failed: " + error.message);
            loginBtn.innerHTML = 'Secure Log In';
            loginBtn.disabled = false;
        }
    };

    const handleSignOut = async () => {
        try {
            await signOut(auth);
            resetBuffer();
        } catch (error) {
            console.error("Sign out error", error);
        }
    };

    // --- Dashboard Logic ---
    const updatePreview = (input) => {
        if (input.files && input.files[0]) {
            currentFileName = input.files[0].name;
            assetNameDisplay.innerText = currentFileName;
            statusIdle.classList.add('hidden');
            statusReady.classList.remove('hidden');
        }
    };

    const resetBuffer = () => {
        fileIn.value = "";
        camIn.value = "";
        statusReady.classList.add('hidden');
        statusPaid.classList.add('hidden');
        statusPrinting.classList.add('hidden');
        statusIdle.classList.remove('hidden');
        currentFileName = "";
    };

    const processPayment = () => {
        payNowBtn.innerHTML = '<i class="fa-solid fa-circle-notch animate-spin mr-3"></i>Authorizing...';
        payNowBtn.disabled = true;

        setTimeout(() => {
            paymentModal.classList.add('hidden');
            statusReady.classList.add('hidden');
            statusPaid.classList.remove('hidden');
            assetNamePaidDisplay.innerText = currentFileName;
            payNowBtn.innerHTML = 'Confirm & Pay ₹3.50';
            payNowBtn.disabled = false;
        }, 2000);
    };

    const startPrint = async () => {
        if (!currentUser) {
            showError("Session Expired. Please log in again.");
            return;
        }

        statusPaid.classList.add('hidden');
        statusPrinting.classList.remove('hidden');
        
        try {
            // Save Transaction to Firestore
            // Path: /artifacts/{appId}/users/{userId}/jobs
            const jobData = {
                fileName: currentFileName,
                timestamp: serverTimestamp(),
                amount: 3.50,
                status: "success"
            };

            await addDoc(collection(db, 'artifacts', appId, 'users', currentUser.uid, 'jobs'), jobData);

            setTimeout(() => {
                showSuccessModal();
            }, 3000);
        } catch (error) {
            console.error("Database Error:", error);
            alert("Database Error: Job could not be saved.");
            statusPrinting.classList.add('hidden');
            statusPaid.classList.remove('hidden');
        }
    };

    const showSuccessModal = () => {
        const modal = document.createElement('div');
        modal.className = 'fixed inset-0 flex items-center justify-center z-50 p-6 modal-overlay';
        modal.innerHTML = `
            <div class="bg-[#161c2d] border border-cyan-400/30 p-10 rounded-[3rem] max-w-sm w-full text-center shadow-2xl">
                <div class="w-20 h-20 bg-cyan-400/10 rounded-full flex items-center justify-center mx-auto mb-6">
                    <i class="fa-solid fa-print text-3xl text-cyan-400"></i>
                </div>
                <h3 class="text-white font-black text-xl mb-3">Job Completed</h3>
                <p class="text-slate-400 text-sm mb-8">Asset printed and logged to your history.</p>
                <button id="finish-btn" class="btn-action w-full py-4 rounded-2xl font-black">Dismiss</button>
            </div>
        `;
        document.body.appendChild(modal);
        statusPrinting.classList.add('hidden');
        statusIdle.classList.remove('hidden');

        document.getElementById('finish-btn').addEventListener('click', () => {
            modal.remove();
            resetBuffer();
        });
    };

    // --- Listeners ---
    loginForm.addEventListener('submit', handleLogin);
    togglePassBtn.addEventListener('click', togglePassword);
    dropZone.addEventListener('click', () => fileIn.click());
    cameraBtn.addEventListener('click', () => camIn.click());
    fileIn.addEventListener('change', (e) => updatePreview(e.target));
    camIn.addEventListener('change', (e) => updatePreview(e.target));
    signOutBtn.addEventListener('click', handleSignOut);
    clearBufferBtn.addEventListener('click', resetBuffer);
    proceedPaymentBtn.addEventListener('click', () => paymentModal.classList.remove('hidden'));
    closeModalBtn.addEventListener('click', () => paymentModal.classList.add('hidden'));
    payNowBtn.addEventListener('click', processPayment);
    executePrintBtn.addEventListener('click', startPrint);

    paymentCards.forEach(card => {
        card.addEventListener('click', () => {
            paymentCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');
        });
    });
});