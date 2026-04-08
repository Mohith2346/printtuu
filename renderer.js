/** PrintIQ Renderer */

let currentUser = null;
let copyCount = 1;
let currentFiles = [];
let currentPreviewIndex = 0;
let cameraStream = null;

const PRICING = {
    colorMode: { 'Black & White': 3, 'Full Color': 10 },
    sides: { 'Single Sided': 2, 'Double Sided': 1 }
};

window.switchToLogin = () => {
    document.getElementById('signup-form').classList.add('hidden');
    document.getElementById('login-form').classList.remove('hidden');
};
window.switchToSignup = () => {
    document.getElementById('login-form').classList.add('hidden');
    document.getElementById('signup-form').classList.remove('hidden');
};
window.togglePassword = () => {
    const p = document.getElementById('pass'), i = document.getElementById('eye-icon');
    p.type = p.type === 'password' ? 'text' : 'password';
    i.classList.toggle('fa-eye-slash'); i.classList.toggle('fa-eye');
};
window.toggleSignupPassword = () => {
    const p = document.getElementById('signup-pass'), i = document.getElementById('signup-eye-icon');
    p.type = p.type === 'password' ? 'text' : 'password';
    i.classList.toggle('fa-eye-slash'); i.classList.toggle('fa-eye');
};
window.handleSignOut = () => {
    currentUser = null;
    document.getElementById('login-screen').style.display = 'flex';
    document.getElementById('dashboard-screen').style.display = 'none';
    document.getElementById('email').value = '';
    document.getElementById('pass').value = '';
};
window.handleForgotPassword = () => alert('Please contact administrator for password reset.');

document.getElementById('signup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('signup-submit-btn');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch animate-spin mr-2"></i>Creating Account...';
    try {
        const result = await window.electronAPI.register(
            document.getElementById('signup-email').value,
            document.getElementById('signup-pass').value,
            document.getElementById('signup-name').value,
            parseInt(document.getElementById('signup-age').value),
            document.getElementById('signup-contact').value
        );
        if (result.success) {
            const lr = await window.electronAPI.login(
                document.getElementById('signup-email').value,
                document.getElementById('signup-pass').value
            );
            if (lr.success) { currentUser = lr.user; showDashboard(); }
            else { alert('Account created. Please log in.'); window.switchToLogin(); btn.disabled = false; btn.innerHTML = 'Create Account'; }
        } else { alert('Registration failed: ' + result.error); btn.disabled = false; btn.innerHTML = 'Create Account'; }
    } catch (err) { alert('Error: ' + err.message); btn.disabled = false; btn.innerHTML = 'Create Account'; }
});

document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('auth-submit-btn');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch animate-spin mr-2"></i>Authenticating...';
    try {
        const result = await window.electronAPI.login(
            document.getElementById('email').value,
            document.getElementById('pass').value
        );
        if (result.success) { currentUser = result.user; showDashboard(); }
        else { alert('Login failed: ' + result.error); btn.disabled = false; btn.innerHTML = 'Log In'; }
    } catch (err) { alert('Error: ' + err.message); btn.disabled = false; btn.innerHTML = 'Log In'; }
});

function showDashboard() {
    document.getElementById('user-display').innerText = 'USER: ' + currentUser.email;
    document.getElementById('user-display').classList.remove('hidden');
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('dashboard-screen').style.display = 'block';
    loadPrinters();
}

window.handleFile = (input) => {
    if (input.files && input.files.length > 0) {
        for (let i = 0; i < input.files.length; i++) currentFiles.push(input.files[i]);
        updateFileList(); showPreviewMode();
    }
};

function updateFileList() {
    const container = document.getElementById('file-list-container');
    const list = document.getElementById('file-list');
    document.getElementById('file-count').innerText = currentFiles.length;
    if (currentFiles.length > 0) {
        container.classList.remove('hidden');
        list.innerHTML = '';
        currentFiles.forEach((file, index) => {
            const item = document.createElement('div');
            item.className = 'flex items-center justify-between bg-white/5 p-3 rounded-xl hover:bg-white/10 transition-colors';
            item.innerHTML = '<div class="flex items-center space-x-3 flex-1 min-w-0"><i class="fa-solid fa-file text-cyan-400 text-xs"></i><span class="text-slate-300 text-xs truncate">' + file.name + '</span></div><button onclick="removeFile(' + index + ')" class="text-red-400 hover:text-red-300 ml-2"><i class="fa-solid fa-times text-xs"></i></button>';
            list.appendChild(item);
        });
    } else { container.classList.add('hidden'); }
}

window.removeFile = (index) => {
    currentFiles.splice(index, 1); updateFileList();
    if (!currentFiles.length) clearPreview();
    else { if (currentPreviewIndex >= currentFiles.length) currentPreviewIndex = currentFiles.length - 1; showPreviewMode(); }
};
window.clearAllFiles = () => { currentFiles = []; updateFileList(); clearPreview(); };

function showPreviewMode() {
    if (!currentFiles.length) return;
    document.getElementById('state-idle').classList.add('hidden');
    document.getElementById('state-preview').classList.remove('hidden');
    currentPreviewIndex = 0; showCurrentPreview();
}

function showCurrentPreview() {
    if (!currentFiles.length) return;
    const file = currentFiles[currentPreviewIndex];
    document.getElementById('preview-filename').innerText = file.name;
    document.getElementById('preview-current-index').innerText = currentPreviewIndex + 1;
    document.getElementById('preview-total-files').innerText = currentFiles.length;
    document.getElementById('total-files-badge').innerText = currentFiles.length;
    document.getElementById('prev-btn').disabled = currentPreviewIndex === 0;
    document.getElementById('next-btn').disabled = currentPreviewIndex === currentFiles.length - 1;
    ['image-preview','pdf-preview','text-preview','file-info'].forEach(id => document.getElementById(id).classList.add('hidden'));
    if (file.type.startsWith('image/')) {
        const r = new FileReader(); r.onload = e => { const img = document.getElementById('image-preview'); img.src = e.target.result; img.classList.remove('hidden'); }; r.readAsDataURL(file);
    } else if (file.type === 'application/pdf') {
        const r = new FileReader(); r.onload = e => { const f = document.getElementById('pdf-preview'); f.src = e.target.result; f.classList.remove('hidden'); }; r.readAsDataURL(file);
    } else if (file.type.startsWith('text/') || file.type === 'application/json') {
        const r = new FileReader(); r.onload = e => { const p = document.getElementById('text-preview'); p.textContent = e.target.result; p.classList.remove('hidden'); }; r.readAsText(file);
    } else {
        document.getElementById('file-type').innerText = file.type || 'Unknown';
        document.getElementById('file-size').innerText = (file.size/1024).toFixed(2) + ' KB';
        document.getElementById('file-info').classList.remove('hidden');
    }
}

window.previousFile = () => { if (currentPreviewIndex > 0) { currentPreviewIndex--; showCurrentPreview(); } };
window.nextFile = () => { if (currentPreviewIndex < currentFiles.length - 1) { currentPreviewIndex++; showCurrentPreview(); } };
window.removeCurrentFile = () => {
    if (currentFiles.length > 0) {
        currentFiles.splice(currentPreviewIndex, 1); updateFileList();
        if (!currentFiles.length) clearPreview();
        else { if (currentPreviewIndex >= currentFiles.length) currentPreviewIndex = currentFiles.length - 1; showCurrentPreview(); }
    }
};
window.clearPreview = () => {
    currentFiles = []; currentPreviewIndex = 0;
    document.getElementById('state-preview').classList.add('hidden');
    document.getElementById('state-idle').classList.remove('hidden');
    document.getElementById('file').value = ''; updateFileList();
};
window.proceedToConfig = () => {
    if (currentFiles.length > 0) {
        document.getElementById('config-file-count').innerText = currentFiles.length;
        document.getElementById('state-preview').classList.add('hidden');
        document.getElementById('state-ready').classList.remove('hidden');
        updatePriceBreakdown();
    }
};

window.openCamera = async () => {
    try {
        cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        document.getElementById('camera-video').srcObject = cameraStream;
        document.getElementById('camera-modal').classList.remove('hidden');
        document.getElementById('captured-count').innerText = '0';
    } catch { alert('Unable to access camera.'); }
};
window.capturePhoto = () => {
    const v = document.getElementById('camera-video');
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);
    c.toBlob(blob => {
        currentFiles.push(new File([blob], 'camera_' + Date.now() + '.jpg', { type: 'image/jpeg' }));
        document.getElementById('captured-count').innerText = currentFiles.filter(f => f.name.startsWith('camera_')).length;
        updateFileList();
    }, 'image/jpeg', 0.95);
};
window.closeCameraModal = () => {
    if (cameraStream) { cameraStream.getTracks().forEach(t => t.stop()); cameraStream = null; }
    document.getElementById('camera-modal').classList.add('hidden');
};
window.finishCapture = () => { closeCameraModal(); if (currentFiles.length > 0) showPreviewMode(); };

window.incrementCopies = () => { if (copyCount < 100) { copyCount++; document.getElementById('copy-count').innerText = copyCount; updatePriceBreakdown(); } };
window.decrementCopies = () => { if (copyCount > 1) { copyCount--; document.getElementById('copy-count').innerText = copyCount; updatePriceBreakdown(); } };

function calculatePrice() {
    const colorMode = document.getElementById('color-mode-select').value;
    const sides = document.getElementById('sides-select').value;
    const colorPrice = PRICING.colorMode[colorMode];
    const sidesPrice = PRICING.sides[sides];
    const totalFiles = currentFiles.length;
    const pricePerSheet = colorPrice + sidesPrice;
    const totalPrice = totalFiles * copyCount * pricePerSheet;
    return { totalFiles, totalSheets: totalFiles * copyCount, pricePerSheet, totalPrice, colorPrice, sidesPrice, colorMode, sides };
}

window.updatePriceBreakdown = () => {
    const p = calculatePrice();
    document.getElementById('price-breakdown').innerText = 'Rs.' + p.colorPrice + ' (' + p.colorMode + ') + Rs.' + p.sidesPrice + ' (' + p.sides + ') = Rs.' + p.pricePerSheet + '/sheet';
};

window.showPay = () => {
    const p = calculatePrice();
    document.getElementById('display-copies').innerText = p.totalFiles + ' files x ' + copyCount + ' copies = ' + p.totalSheets + ' sheets';
    document.getElementById('total-price').innerText = 'Rs.' + p.totalPrice.toFixed(2);
    document.getElementById('payment-view').classList.remove('hidden');
    document.getElementById('payment-processing-view').classList.add('hidden');
    const btn = document.getElementById('razorpay-pay-btn');
    btn.disabled = false;
    btn.innerHTML = '<img src="https://razorpay.com/favicon.ico" style="width:18px;height:18px;border-radius:4px;" alt=""> <span>Pay with Razorpay</span>';
    document.getElementById('modal').classList.remove('hidden');
};

window.hidePay = () => {
    document.getElementById('modal').classList.add('hidden');
    document.getElementById('payment-processing-view').classList.add('hidden');
    document.getElementById('payment-view').classList.remove('hidden');
};

window.retryPayment = () => {
    document.getElementById('pay-failed').classList.add('hidden');
    document.getElementById('payment-processing-view').classList.add('hidden');
    document.getElementById('payment-view').classList.remove('hidden');
};

window.startRazorpayPayment = async () => {
    if (typeof Razorpay === 'undefined') {
        alert('Razorpay script not loaded. Check internet connection and restart.');
        return;
    }

    const p = calculatePrice();
    const btn = document.getElementById('razorpay-pay-btn');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch animate-spin mr-2"></i>Creating order...';

    // Step 1: Create order on server (main process)
    const orderRes = await window.electronAPI.createRazorpayOrder(p.totalPrice, 'printiq_' + Date.now());

    if (!orderRes.success) {
        btn.disabled = false;
        btn.innerHTML = '<img src="https://razorpay.com/favicon.ico" style="width:18px;height:18px;border-radius:4px;" alt=""> <span>Pay with Razorpay</span>';
        alert('Order creation failed: ' + orderRes.error + '\n\nCheck your Razorpay test keys in main.js');
        return;
    }

    btn.disabled = false;
    btn.innerHTML = '<img src="https://razorpay.com/favicon.ico" style="width:18px;height:18px;border-radius:4px;" alt=""> <span>Pay with Razorpay</span>';

    // Step 2: Open Razorpay checkout using official handler pattern
    var options = {
        key: orderRes.keyId,
        amount: orderRes.order.amount,
        currency: 'INR',
        name: 'PrintIQ',
        description: p.totalFiles + ' file(s) x ' + copyCount + ' copies',
        image: '',
        order_id: orderRes.order.id,
        handler: async function (response) {
            // Payment success — verify signature
            document.getElementById('payment-view').classList.add('hidden');
            document.getElementById('payment-processing-view').classList.remove('hidden');
            document.getElementById('pay-spinner').classList.remove('hidden');
            document.getElementById('pay-success').classList.add('hidden');
            document.getElementById('pay-failed').classList.add('hidden');

            const verify = await window.electronAPI.verifyRazorpayPayment(
                response.razorpay_order_id,
                response.razorpay_payment_id,
                response.razorpay_signature
            );

            if (verify.success && verify.valid) {
                for (const file of currentFiles) {
                    await window.electronAPI.createJob(currentUser.id, {
                        fileName: file.name, copies: copyCount,
                        colorMode: p.colorMode, sides: p.sides,
                        amount: p.totalPrice, status: 'paid'
                    });
                }
                document.getElementById('pay-spinner').classList.add('hidden');
                document.getElementById('pay-success').classList.remove('hidden');
                document.getElementById('pay-txn-id').innerText = 'Txn ID: ' + response.razorpay_payment_id;
                setTimeout(() => startPrinting(p), 2000);
            } else {
                document.getElementById('pay-spinner').classList.add('hidden');
                document.getElementById('pay-failed').classList.remove('hidden');
                document.getElementById('pay-error-msg').innerText = 'Signature verification failed.';
            }
        },
        prefill: {
            name: currentUser ? currentUser.name || '' : '',
            email: currentUser ? currentUser.email : '',
            contact: currentUser ? currentUser.contact || '' : ''
        },
        notes: { address: 'PrintIQ Print Shop' },
        theme: { color: '#2563eb' }
    };

    var rzp1 = new Razorpay(options);

    rzp1.on('payment.failed', function (response) {
        document.getElementById('payment-view').classList.add('hidden');
        document.getElementById('payment-processing-view').classList.remove('hidden');
        document.getElementById('pay-spinner').classList.add('hidden');
        document.getElementById('pay-success').classList.add('hidden');
        document.getElementById('pay-failed').classList.remove('hidden');
        document.getElementById('pay-error-msg').innerText =
            response.error.description + ' (' + response.error.reason + ')';
        console.error('Payment failed:', response.error);
    });

    rzp1.open();
};

function startPrinting(p) {
    document.getElementById('modal').classList.add('hidden');
    document.getElementById('payment-processing-view').classList.add('hidden');
    document.getElementById('payment-view').classList.remove('hidden');
    document.getElementById('state-ready').classList.add('hidden');
    document.getElementById('state-printing').classList.remove('hidden');

    (async () => {
        let sent = 0, failed = 0, errors = [];
        for (const file of currentFiles) {
            try {
                const arrayBuffer = await file.arrayBuffer();
                const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
                const res = await window.electronAPI.printFile(
                    base64, file.type || 'application/octet-stream', file.name,
                    selectedPrinter, copyCount, p.colorMode, p.sides
                );
                if (res.success) sent++;
                else { failed++; errors.push(file.name + ': ' + res.error); console.error('Print failed:', res.error); }
            } catch (e) { failed++; errors.push(file.name + ': ' + e.message); console.error(e); }
        }
        let msg = sent + ' file(s) sent to printer.\nTotal Paid: Rs.' + p.totalPrice.toFixed(2);
        if (failed) msg += '\n\n' + failed + ' file(s) failed:\n' + errors.join('\n');
        alert('PRINT JOB\n' + msg);
        location.reload();
    })();
}

// ── Printer Selection (any installed printer) ──────────────────────────────
let selectedPrinter = null;

async function loadPrinters() {
    const res = await window.electronAPI.getPrinters();
    if (!res.success || !res.printers.length) return;

    const card = document.getElementById('printer-selector-card');
    const select = document.getElementById('printer-select');
    select.innerHTML = '';

    // Filter out offline/error printers
    const available = res.printers.filter(p =>
        !p.status || p.status === 0 || p.status === 'Normal'
    );
    const list = available.length ? available : res.printers;

    list.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p.name;
        opt.textContent = p.name;
        select.appendChild(opt);
    });

    // Priority: USB Epson > any Epson > default > first
    const usbEpson = list.find(p => p.name.toLowerCase().includes('epson') && p.portName && p.portName.toLowerCase().includes('usb'));
    const anyEpson = list.find(p => p.name.toLowerCase().includes('epson'));
    const def = list.find(p => p.isDefault);
    const best = usbEpson || anyEpson || def || list[0];

    if (best) {
        selectedPrinter = best.name;
        select.value = best.name;
    }

    card.classList.remove('hidden');
    console.log('Selected printer:', selectedPrinter);
}

window.onPrinterChange = (val) => { selectedPrinter = val; };

window.openPrevFilesModal = async () => {
    const modal = document.getElementById('prev-files-modal');
    const loading = document.getElementById('prev-files-loading');
    const empty = document.getElementById('prev-files-empty');
    const list = document.getElementById('prev-files-list');

    modal.classList.remove('hidden');
    loading.classList.remove('hidden');
    empty.classList.add('hidden');
    list.classList.add('hidden');
    list.innerHTML = '';

    try {
        const res = await window.electronAPI.getUserJobs(currentUser.id);
        loading.classList.add('hidden');

        if (!res.success || !res.jobs || res.jobs.length === 0) {
            empty.classList.remove('hidden');
            return;
        }

        // Deduplicate by file_name, keep latest entry per name
        const seen = new Set();
        const unique = res.jobs.filter(j => {
            if (seen.has(j.file_name)) return false;
            seen.add(j.file_name); return true;
        });

        unique.forEach(job => {
            const date = new Date(job.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
            const item = document.createElement('div');
            item.className = 'flex items-center justify-between bg-white/5 hover:bg-white/10 transition-colors rounded-2xl p-4';
            item.innerHTML = `
                <div class="flex items-center space-x-3 flex-1 min-w-0">
                    <div class="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style="background:rgba(139,92,246,0.15);">
                        <i class="fa-solid fa-file text-xs" style="color:#8b5cf6;"></i>
                    </div>
                    <div class="min-w-0">
                        <p class="text-white text-xs font-bold truncate">${job.file_name}</p>
                        <p class="text-slate-500 text-[10px] mt-0.5">${date} &nbsp;·&nbsp; ${job.color_mode} &nbsp;·&nbsp; ${job.sides}</p>
                    </div>
                </div>
                <button onclick="reUploadPrevFile('${job.file_name.replace(/'/g, "\\'")}')"
                    class="ml-4 flex-shrink-0 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors"
                    style="background:rgba(139,92,246,0.15);color:#a78bfa;">
                    <i class="fa-solid fa-upload mr-1"></i>Re-upload
                </button>`;
            list.appendChild(item);
        });

        list.classList.remove('hidden');
    } catch (err) {
        loading.classList.add('hidden');
        empty.classList.remove('hidden');
        console.error('Failed to load previous jobs:', err);
    }
};

window.closePrevFilesModal = () => {
    document.getElementById('prev-files-modal').classList.add('hidden');
};

window.reUploadPrevFile = (fileName) => {
    closePrevFilesModal();
    // Open the file picker — user selects the same file again
    // We set a data attribute so handleFile knows the suggested name
    const input = document.getElementById('file');
    input.setAttribute('data-suggested', fileName);
    input.click();
};
