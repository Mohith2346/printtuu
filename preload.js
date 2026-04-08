const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  login: (email, password) => ipcRenderer.invoke('db:login', email, password),
  register: (email, password, name, age, contact) => ipcRenderer.invoke('db:register', email, password, name, age, contact),
  createJob: (userId, jobData) => ipcRenderer.invoke('db:createJob', userId, jobData),
  getUserJobs: (userId) => ipcRenderer.invoke('db:getUserJobs', userId),
  getJobById: (jobId) => ipcRenderer.invoke('db:getJobById', jobId),
  updateJobStatus: (jobId, status) => ipcRenderer.invoke('db:updateJobStatus', jobId, status),
  generateUpiQR: (amount, txnNote) => ipcRenderer.invoke('payment:generateUpiQR', amount, txnNote),
  createRazorpayOrder: (amount, receipt) => ipcRenderer.invoke('razorpay:createOrder', amount, receipt),
  verifyRazorpayPayment: (orderId, paymentId, signature) => ipcRenderer.invoke('razorpay:verifyPayment', orderId, paymentId, signature),
  getPrinters: () => ipcRenderer.invoke('printer:getList'),
  printFile: (fileDataBase64, mimeType, jobName, printerName, copies, colorMode, sides) =>
    ipcRenderer.invoke('printer:print', fileDataBase64, mimeType, jobName, printerName, copies, colorMode, sides)
});
