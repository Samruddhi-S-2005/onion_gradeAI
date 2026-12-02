// App State
let currentInspection = {};
let inspectionHistory = [];
try {
    inspectionHistory = JSON.parse(localStorage.getItem('inspectionHistory')) || [];
} catch(e) {
    console.warn("localStorage not available", e);
}
let aiMode = 'DEMO';
let selectedImageFile = null;
let stream = null;

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    updateDashboardStats();
    loadDemoImageAsBlob();
    checkBackendStatus();
    setInterval(checkBackendStatus, 10000);
});

async function checkBackendStatus() {
    try {
        const res = await fetch('/api/health');
        if (res.ok) {
            document.getElementById('network-badge').innerText = 'Backend Connected';
            document.getElementById('network-badge').style.background = 'rgba(76, 175, 80, 0.2)';
            document.getElementById('network-badge').style.color = '#4CAF50';
            const diag = document.getElementById('diag-backend');
            if(diag) {
                diag.innerText = 'Connected';
                diag.style.color = 'var(--primary-color)';
            }
        } else {
            throw new Error();
        }
    } catch (e) {
        document.getElementById('network-badge').innerText = 'Disconnected';
        document.getElementById('network-badge').style.background = 'rgba(244, 67, 54, 0.2)';
        document.getElementById('network-badge').style.color = '#F44336';
        const diag = document.getElementById('diag-backend');
        if(diag) {
            diag.innerText = 'Disconnected';
            diag.style.color = '#F44336';
        }
    }
}

// Navigation
function navTo(viewId) {
    // Hide all views
    document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
    
    // Show target view
    document.getElementById(`view-${viewId}`).classList.remove('hidden');
    
    // Manage header and bottom nav
    if (viewId === 'splash') {
        document.getElementById('topbar').classList.add('hidden');
        document.getElementById('bottom-nav').classList.add('hidden');
    } else {
        document.getElementById('topbar').classList.remove('hidden');
        document.getElementById('bottom-nav').classList.remove('hidden');
        document.getElementById('bottom-nav').style.display = 'flex';
        
        // Update nav active state
        document.querySelectorAll('#bottom-nav a').forEach(a => a.classList.remove('active'));
        const navLink = document.getElementById(`nav-${viewId}`);
        if(navLink) navLink.classList.add('active');
    }

    if (viewId === 'dashboard') updateDashboardStats();
    if (viewId === 'history') renderHistory();
    if (viewId === 'capture') startCamera();
    else stopCamera();
}

// Flow: New Inspection -> Capture
function goToCapture() {
    currentInspection = {
        id: 'INSP-' + Date.now(),
        lotId: document.getElementById('lot-id').value,
        center: document.getElementById('center').value,
        supplier: document.getElementById('supplier').value,
        operator: document.getElementById('operator').value,
        date: new Date().toISOString()
    };
    navTo('capture');
}

// Camera / Capture Logic
async function startCamera() {
    try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        document.getElementById('camera-preview').srcObject = stream;
        document.getElementById('camera-preview').classList.remove('hidden');
        document.getElementById('image-preview').classList.add('hidden');
        resetCaptureState();
    } catch (err) {
        console.warn("Camera not available, fallback to upload.");
        // Hide camera, show upload
        document.getElementById('camera-preview').classList.add('hidden');
    }
}

function stopCamera() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }
}

function resetCaptureState() {
    document.getElementById('capture-actions').classList.remove('hidden');
    document.getElementById('preview-actions').classList.add('hidden');
    selectedImageFile = null;
}

function captureImage() {
    const video = document.getElementById('camera-preview');
    const canvas = document.getElementById('camera-canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    
    canvas.toBlob(blob => {
        selectedImageFile = blob;
        showImagePreview(URL.createObjectURL(blob));
    }, 'image/jpeg', 0.9);
}

function handleFileUpload(event) {
    if (event.target.files && event.target.files[0]) {
        selectedImageFile = event.target.files[0];
        showImagePreview(URL.createObjectURL(selectedImageFile));
    }
}

async function useDemoImage() {
    try {
        // Append timestamp to bypass browser cache, ensuring we get the fresh JPEG, not a cached AVIF
        const response = await fetch('/demo/sample_onion_lot.jpg?t=' + new Date().getTime());
        if (!response.ok) throw new Error("Demo image not found");
        const blob = await response.blob();
        console.log("Demo image fetched. Type:", blob.type, "Size:", blob.size);
        selectedImageFile = blob; // Store as blob directly
        showImagePreview(URL.createObjectURL(blob));
    } catch(err) {
        alert("Demo image could not be loaded. Ensure demo/sample_onion_lot.jpg exists.");
    }
}

function loadDemoImageAsBlob() {
    // Preload demo image if possible
}

function showImagePreview(url) {
    stopCamera();
    const preview = document.getElementById('image-preview');
    preview.src = url;
    preview.classList.remove('hidden');
    document.getElementById('camera-preview').classList.add('hidden');
    
    document.getElementById('capture-actions').classList.add('hidden');
    document.getElementById('preview-actions').classList.remove('hidden');
}

function retakeImage() {
    startCamera();
}

// AI Analysis Logic
async function analyzeImage() {
    if (!selectedImageFile) return alert("No image selected");
    
    navTo('analysis');
    
    // Simulate stages for demo effect
    const stages = [1, 2, 3, 4];
    for (let i of stages) {
        const el = document.getElementById(`stage-${i}`);
        el.classList.add('active');
        await new Promise(r => setTimeout(r, 600)); // wait
        el.classList.replace('active', 'done');
        el.innerText = el.innerText.replace('⏳', '✅');
    }

    const formData = new FormData();
    formData.append('image', selectedImageFile, "sample_onion_lot.jpg");
    formData.append('ai_mode', aiMode);

    console.log("Image type:", selectedImageFile.type);
    console.log("Image size:", selectedImageFile.size);
    console.log("FormData image:", formData.get("image"));

    try {
        const res = await fetch('/api/analyze', {
            method: 'POST',
            body: formData
        });
        
        if (!res.ok) throw new Error("Analysis failed");
        const data = await res.json();
        
        currentInspection.results = data;
        
        // Render Results
        renderResults(data);
        navTo('results');
        
    } catch (err) {
        console.error(err);
        alert("Inference Error. Please ensure backend is running or check network.");
        navTo('capture');
    }
}

// Result Rendering
function renderResults(data) {
    const { metrics, detections } = data;
    
    document.getElementById('res-total').innerText = metrics.total_detected;
    document.getElementById('res-gradea').innerText = metrics.grade_a_count;
    document.getElementById('res-defects').innerText = metrics.defect_count;
    
    document.getElementById('res-pct-gradea').innerText = metrics.grade_a_percent + '%';
    document.getElementById('res-pct-urs').innerText = metrics.urs_percent + '%';
    
    document.getElementById('res-pct-rotten').innerText = calculatePercent(metrics.class_distribution['Rotten'], metrics.total_detected) + '%';
    document.getElementById('res-pct-sprouted').innerText = calculatePercent(metrics.class_distribution['Sprouted'], metrics.total_detected) + '%';
    document.getElementById('res-pct-damaged').innerText = calculatePercent(metrics.class_distribution['Damaged'], metrics.total_detected) + '%';
    document.getElementById('res-pct-undersized').innerText = calculatePercent(metrics.class_distribution['Undersized'], metrics.total_detected) + '%';

    const statusEl = document.getElementById('res-status');
    statusEl.innerText = metrics.status;
    statusEl.style.color = metrics.status === 'ACCEPTED' ? 'var(--primary-color)' : 
                          metrics.status === 'REJECTED' ? '#c62828' : '#FF9800';

    drawBoundingBoxes(detections);
}

function calculatePercent(count, total) {
    if (!total) return 0;
    return ((count || 0) / total * 100).toFixed(1);
}

function drawBoundingBoxes(detections) {
    const img = document.getElementById('image-preview');
    const canvas = document.getElementById('annotated-canvas');
    const ctx = canvas.getContext('2d');
    
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    
    const colors = {
        'Grade A': '#4CAF50',
        'Rotten': '#F44336',
        'Sprouted': '#9C27B0',
        'Damaged': '#FF9800',
        'Undersized': '#2196F3'
    };

    detections.forEach(d => {
        const [x1, y1, x2, y2] = d.bbox;
        const color = colors[d.class] || '#ffffff';
        
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(2, canvas.width * 0.005);
        ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
        
        // Label bg
        ctx.fillStyle = color;
        const fontSize = Math.max(12, canvas.width * 0.02);
        ctx.font = `${fontSize}px Arial`;
        const text = `${d.class} ${(d.confidence*100).toFixed(0)}%`;
        const textWidth = ctx.measureText(text).width;
        
        ctx.fillRect(x1, y1 - fontSize - 4, textWidth + 8, fontSize + 4);
        ctx.fillStyle = '#fff';
        ctx.fillText(text, x1 + 4, y1 - 4);
    });
}

// Saving & Reports
function saveInspection() {
    // Save annotated image to currentInspection for report
    const canvas = document.getElementById('annotated-canvas');
    currentInspection.annotatedImage = canvas.toDataURL('image/jpeg', 0.6);
    
    inspectionHistory.push(currentInspection);
    try {
        localStorage.setItem('inspectionHistory', JSON.stringify(inspectionHistory));
    } catch(e) {
        console.warn("Could not save to localStorage", e);
    }
    
    generateReport(currentInspection);
    navTo('report');
}

function generateReport(inspection) {
    const { lotId, center, supplier, operator, date, results } = inspection;
    const dateStr = new Date(date).toLocaleString();
    
    let html = `
        <p><strong>Inspection ID:</strong> ${inspection.id}</p>
        <p><strong>Lot ID:</strong> ${lotId}</p>
        <p><strong>Procurement Center:</strong> ${center}</p>
        <p><strong>Supplier/Farmer:</strong> ${supplier}</p>
        <p><strong>Operator:</strong> ${operator}</p>
        <p><strong>Date & Time:</strong> ${dateStr}</p>
        <hr style="margin:15px 0; border:0; border-top:1px solid #eee;">
        
        <h3 style="margin-bottom:10px;">Detection Summary</h3>
        <div style="display:flex; justify-content:space-between; margin-bottom:15px; font-weight:bold;">
            <span>TOTAL ONIONS: ${results.metrics.total_detected}</span>
            <span style="color:var(--primary-color)">GRADE A: ${results.metrics.grade_a_count} (${results.metrics.grade_a_percent}%)</span>
        </div>
        
        <h3 style="margin-bottom:10px;">Quality Metrics</h3>
        <p><strong>Defects:</strong> ${results.metrics.defect_count} (${results.metrics.defect_percent}%)</p>
        <p><strong>URS:</strong> ${results.metrics.urs_percent}%</p>
        
        <h2 style="text-align:center; margin-top:20px; color:${results.metrics.status==='ACCEPTED'?'var(--primary-color)':'#d32f2f'}">${results.metrics.status}</h2>
    `;
    
    document.getElementById('report-details').innerHTML = html;
    
    const imgContainer = document.querySelector('.report-images');
    imgContainer.innerHTML = `<img src="${inspection.annotatedImage}" style="width:100%; border-radius:8px; margin-top:20px;">`;
}

// History
function renderHistory() {
    const list = document.getElementById('history-list');
    list.innerHTML = '';
    
    if (inspectionHistory.length === 0) {
        list.innerHTML = '<p style="text-align:center; padding:20px;">No inspections yet.</p>';
        return;
    }
    
    [...inspectionHistory].reverse().forEach((item, index) => {
        const div = document.createElement('div');
        div.className = 'history-item';
        div.innerHTML = `
            <div class="history-item-details">
                <strong>${item.lotId}</strong>
                <span>${new Date(item.date).toLocaleDateString()} - ${item.center}</span>
                <span>Status: ${item.results.metrics.status}</span>
            </div>
            <div>
                <button class="btn primary" style="padding: 8px; width:auto; font-size:0.8rem;" onclick="viewPastReport(${inspectionHistory.length - 1 - index})">Report</button>
            </div>
        `;
        list.appendChild(div);
    });
}

window.viewPastReport = function(index) {
    const insp = inspectionHistory[index];
    if(insp) {
        generateReport(insp);
        navTo('report');
    }
}

// Dashboard
function updateDashboardStats() {
    document.getElementById('dash-total').innerText = inspectionHistory.length;
    
    if (inspectionHistory.length > 0) {
        const sum = inspectionHistory.reduce((acc, curr) => acc + curr.results.metrics.grade_a_percent, 0);
        document.getElementById('dash-grade-a').innerText = (sum / inspectionHistory.length).toFixed(1) + '%';
        
        const reviews = inspectionHistory.filter(h => h.results.metrics.status === 'REVIEW REQUIRED').length;
        document.getElementById('dash-review').innerText = reviews;
    }
}

// Settings
function updateAIMode() {
    aiMode = document.getElementById('settings-ai-mode').value;
    const txt = aiMode === 'DEMO' ? 'DEMO INFERENCE' : 'YOLO11 MODEL';
    document.getElementById('ai-mode-badge').innerText = txt;
    if(document.getElementById('diag-ai-mode')) {
        document.getElementById('diag-ai-mode').innerText = txt;
    }
}

function clearData() {
    if(confirm("Clear all inspection history?")) {
        inspectionHistory = [];
        try {
            localStorage.removeItem('inspectionHistory');
        } catch (e) {}
        updateDashboardStats();
        alert("Data cleared");
    }
}
