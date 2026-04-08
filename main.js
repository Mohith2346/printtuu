const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const http = require('http');
const url = require('url');
const QRCode = require('qrcode');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const print = require('pdf-to-printer');
const { initializeDatabase } = require('./db-config');
const { createUser, authenticateUser, createPrintJob, getUserJobs, getJobById, updateJobStatus } = require('./db-operations');

const RAZORPAY_KEY_ID = 'rzp_test_SVX6hELpyLK58f';
const RAZORPAY_KEY_SECRET = '6y9vvF4PZpxFzfq4yA6H4qMe';
const razorpay = new Razorpay({ key_id: RAZORPAY_KEY_ID, key_secret: RAZORPAY_KEY_SECRET });
const DEFAULT_HTTP_PORT = parseInt(process.env.PORT, 10) || 8080;

// ── Local HTTP Server ──────────────────────────────────────────────────────
function startLocalServer() {
    return new Promise((resolve, reject) => {
        const server = http.createServer((req, res) => {
            let filePath = '.' + req.url;
            if (filePath === './') {
                filePath = './index.html';
            }

            const fullPath = path.join(__dirname, filePath);
            const ext = path.extname(filePath).toLowerCase();

            // Security: prevent directory traversal
            if (!fullPath.startsWith(__dirname)) {
                res.writeHead(403, { 'Content-Type': 'text/plain' });
                res.end('Forbidden');
                return;
            }

            fs.readFile(fullPath, (err, content) => {
                if (err) {
                    if (err.code === 'ENOENT') {
                        res.writeHead(404, { 'Content-Type': 'text/plain' });
                        res.end('Not Found');
                    } else {
                        res.writeHead(500, { 'Content-Type': 'text/plain' });
                        res.end('Server Error');
                    }
                } else {
                    let contentType = 'text/plain';
                    if (ext === '.html') contentType = 'text/html';
                    else if (ext === '.css') contentType = 'text/css';
                    else if (ext === '.js') contentType = 'application/javascript';
                    else if (ext === '.json') contentType = 'application/json';
                    else if (ext === '.png') contentType = 'image/png';
                    else if (ext === '.jpg' || ext === '.jpeg') contentType = 'image/jpeg';
                    else if (ext === '.gif') contentType = 'image/gif';
                    else if (ext === '.svg') contentType = 'image/svg+xml';

                    res.writeHead(200, { 'Content-Type': contentType });
                    res.end(content, 'utf-8');
                }
            });
        });

        let currentPort = DEFAULT_HTTP_PORT;

        const onListening = () => {
            const address = server.address();
            console.log(`✓ Local HTTP server running on http://localhost:${address.port}`);
            resolve({ server, port: address.port });
        };

        server.on('error', (err) => {
            console.error('Failed to start HTTP server:', err);
            if (err.code === 'EADDRINUSE' && currentPort === DEFAULT_HTTP_PORT) {
                console.warn(`Port ${DEFAULT_HTTP_PORT} is busy, falling back to an available port.`);
                currentPort = 0;
                server.listen(currentPort, 'localhost', onListening);
                return;
            }
            reject(err);
        });

        server.listen(currentPort, 'localhost', onListening);
    });
}

function createWindow(port) {
    const win = new BrowserWindow({
        width: 1200,
        height: 800,
        title: 'PrintIQ Desktop',
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js'),
            webSecurity: false
        }
    });
    win.webContents.setWindowOpenHandler(({ url }) =>
        url.startsWith('https://') ? { action: 'allow' } : { action: 'deny' }
    );
    win.loadURL(`http://localhost:${port}`);
    win.setMenuBarVisibility(false);
    // win.webContents.openDevTools(); // uncomment for debugging
}

// ── DB ─────────────────────────────────────────────────────────────────────
ipcMain.handle('db:login', async(_e, email, password) => authenticateUser(email, password));
ipcMain.handle('db:register', async(_e, email, password, name, age, contact) => createUser(email, password, name, age, contact));
ipcMain.handle('db:createJob', async(_e, userId, jobData) => createPrintJob(userId, jobData));
ipcMain.handle('db:getUserJobs', async(_e, userId) => getUserJobs(userId));
ipcMain.handle('db:getJobById', async(_e, jobId) => getJobById(jobId));
ipcMain.handle('db:updateJobStatus', async(_e, jobId, status) => updateJobStatus(jobId, status));

// ── Razorpay ───────────────────────────────────────────────────────────────
ipcMain.handle('razorpay:createOrder', async(_e, amountInRupees, receipt) => {
    try {
        const order = await razorpay.orders.create({
            amount: Math.round(amountInRupees * 100),
            currency: 'INR',
            receipt: receipt || 'printiq_' + Date.now(),
            payment_capture: 1
        });
        return { success: true, order, keyId: RAZORPAY_KEY_ID };
    } catch (err) { return { success: false, error: err.message }; }
});

ipcMain.handle('razorpay:verifyPayment', async(_e, orderId, paymentId, signature) => {
    try {
        const expected = crypto.createHmac('sha256', RAZORPAY_KEY_SECRET)
            .update(orderId + '|' + paymentId).digest('hex');
        return { success: true, valid: expected === signature };
    } catch (err) { return { success: false, error: err.message }; }
});

ipcMain.handle('payment:generateUpiQR', async(_e, amount, txnNote) => {
    const upiUri = 'upi://pay?pa=murugavelmohith4@okicici&pn=Murugavel%20mohith4&am=' +
        amount.toFixed(2) + '&cu=INR&tn=' + encodeURIComponent(txnNote);
    try { return { success: true, qrDataUrl: await QRCode.toDataURL(upiUri, { width: 260, margin: 1 }) }; } catch (err) { return { success: false, error: err.message }; }
});

// ── Printer — any installed printer via Windows spooler ────────────────────
const { exec } = require('child_process');

ipcMain.handle('printer:getList', async() => {
    try {
        const printers = await print.getPrinters();
        return {
            success: true,
            printers: printers.map(p => ({
                name: p.name,
                isDefault: p.isDefault,
                status: p.status,
                portName: p.portName || ''
            }))
        };
    } catch (err) { return { success: false, error: err.message }; }
});

ipcMain.handle('printer:print', async(_e, fileDataBase64, mimeType, jobName, printerName, copies, colorMode, sides) => {
    try {
        const ext = mimeType.includes('pdf') ? '.pdf' :
            mimeType.includes('png') ? '.png' :
            mimeType.includes('jpeg') || mimeType.includes('jpg') ? '.jpg' :
            mimeType.includes('docx') || mimeType.includes('wordprocessing') ? '.docx' :
            mimeType.includes('text') ? '.txt' : '.pdf';

        const tmpPath = path.join(os.tmpdir(), 'printiq_' + Date.now() + ext);
        fs.writeFileSync(tmpPath, Buffer.from(fileDataBase64, 'base64'));
        console.log('Printing:', tmpPath, '→', printerName);

        const copiesInt = parseInt(copies) || 1;

        // ── PDF: use pdf-to-printer ──────────────────────────────────────────
        if (ext === '.pdf') {
            for (let i = 0; i < copiesInt; i++) {
                await print.print(tmpPath, {
                    printer: printerName || undefined,
                    win32: [
                        sides === 'Double Sided' ? '-print-setting Duplex=DuplexNoTumble' : '-print-setting Duplex=None',
                        colorMode === 'Black & White' ? '-print-setting OutputColor=PrintAsGrayscale' : ''
                    ].filter(Boolean)
                });
            }
            // Wait briefly so spooler can take ownership before deleting the temp file
            await new Promise(resolve => setTimeout(resolve, 2000));
            fs.unlink(tmpPath, (err) => { if (err) console.warn('Failed to delete temp file:', err); });
            return { success: true };
        }

        // ── Images (JPG/PNG): try pdf-to-printer, fallback to old shimgvw if needed
        if (ext === '.jpg' || ext === '.png') {
            try {
                for (let i = 0; i < copiesInt; i++) {
                    await print.print(tmpPath, { printer: printerName || undefined });
                }
                await new Promise(resolve => setTimeout(resolve, 2000));
                fs.unlink(tmpPath, (err) => { if (err) console.warn('Failed to delete temp file:', err); });
                console.log('✓ Image sent to printer via pdf-to-printer fallback');
                return { success: true };
            } catch (fallbackErr) {
                console.warn('pdf-to-printer failed for image, using shimgvw fallback:', fallbackErr.message);
            }

            const printerEscaped = (printerName || '').replace(/"/g, '');
            const cmd = `rundll32 shimgvw.dll,ImageView_PrintTo /pt "${tmpPath}" "${printerEscaped}"`;
            return await new Promise((resolve) => {
                exec(cmd, (err) => {
                    setTimeout(() => fs.unlink(tmpPath, (err) => { if (err) console.warn('Failed to delete temp file:', err); }), 7000);
                    if (err) {
                        console.error('Image print error:', err.message);
                        resolve({ success: false, error: err.message });
                    } else {
                        console.log('✓ Image sent to printer');
                        resolve({ success: true });
                    }
                });
            });
        }

        // ── DOCX / TXT: use PowerShell Word automation or notepad ────────────
        if (ext === '.docx') {
            const printerEscaped = (printerName || '').replace(/'/g, '');
            const psCmd = `
        $word = New-Object -ComObject Word.Application
        $word.Visible = $false
        $doc = $word.Documents.Open('${tmpPath.replace(/\\/g, '\\\\')}')
        $word.ActivePrinter = '${printerEscaped}'
        $doc.PrintOut()
        Start-Sleep -Seconds 3
        $doc.Close($false)
        $word.Quit()
      `.trim().replace(/\n\s+/g, '; ');
            return await new Promise((resolve) => {
                exec(`powershell -Command "${psCmd}"`, (err) => {
                    setTimeout(() => fs.unlink(tmpPath, () => {}), 8000);
                    if (err) {
                        console.error('DOCX print error:', err.message);
                        resolve({ success: false, error: err.message });
                    } else resolve({ success: true });
                });
            });
        }

        if (ext === '.txt') {
            const printerEscaped = (printerName || '').replace(/"/g, '');
            const cmd = `notepad /p "${tmpPath}"`;
            return await new Promise((resolve) => {
                exec(cmd, (err) => {
                    setTimeout(() => fs.unlink(tmpPath, () => {}), 5000);
                    if (err) resolve({ success: false, error: err.message });
                    else resolve({ success: true });
                });
            });
        }

        fs.unlink(tmpPath, () => {});
        return { success: false, error: 'Unsupported file type: ' + ext };

    } catch (err) {
        console.error('Print error:', err);
        return { success: false, error: err.message };
    }
});

// ── App lifecycle ──────────────────────────────────────────────────────────
app.whenReady().then(async () => {
    // Check if printiq-web server is running on 8080
    const http = require('http');
    const serverRunning = await new Promise((resolve) => {
        const req = http.get('http://localhost:8080', (res) => { resolve(true); req.destroy(); });
        req.on('error', () => resolve(false));
        req.setTimeout(2000, () => { resolve(false); req.destroy(); });
    });

    const win = new BrowserWindow({
        width: 1200, height: 800, title: 'PrintIQ Desktop',
        webPreferences: {
            nodeIntegration: false, contextIsolation: true,
            preload: path.join(__dirname, 'preload.js'), webSecurity: false
        }
    });
    win.webContents.setWindowOpenHandler(({ url }) =>
        url.startsWith('https://') ? { action: 'allow' } : { action: 'deny' }
    );
    win.setMenuBarVisibility(false);

    // Block Ctrl+P (print dialog) at Electron native level
    win.webContents.on('before-input-event', (event, input) => {
      if (input.control && (input.key === 'p' || input.key === 'P')) {
        event.preventDefault();
      }
    });

    if (serverRunning) {
        win.loadURL('http://localhost:8080');
        console.log('✓ Loaded web server at http://localhost:8080');
    } else {
        // Show error page telling user to start the web server
        win.loadURL('data:text/html,<html><body style="font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#0f172a;color:#e2e8f0;flex-direction:column;gap:1rem;"><h1 style="color:#ef4444;">⚠ PrintIQ Server Not Running</h1><p style="color:#94a3b8;">Please start the web server first:</p><code style="background:#1e293b;padding:.5rem 1rem;border-radius:.5rem;color:#60a5fa;">cd printiq-web &amp;&amp; node server.js</code><p style="color:#64748b;font-size:.8rem;">Then restart this app.</p></body></html>');
        console.warn('⚠ Web server not running on port 8080. Start printiq-web/server.js first.');
    }
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});