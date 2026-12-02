# Onion Grade AI

Mobile Edge System for Onion Quality Assessment, Grading & Defect Identification.

Onion Grade AI is a FastAPI + mobile-first web application prototype designed for procurement centers (e.g., Nashik APMC, Lasalgaon, Pimpalgaon) to inspect onion lots, detect defects, visualize bounding boxes, and compute automated lot acceptance metrics.

---

## Features

- **Mobile-First Inspection Workflow**:
  - **Lot Metadata Capture**: Record Lot ID, Procurement Center, Supplier/Farmer, and Operator details.
  - **Flexible Image Input**: Capture directly from a device camera, upload an image file, or test with the built-in sample lot image (`frontend/demo/sample_onion_lot.jpg`).
  - **Visual Results & Grading**: Displays annotated images with bounding boxes, confidence scores, class counts, quality percentages, and lot status (`ACCEPTED`, `REVIEW REQUIRED`, or `REJECTED`).
  - **Inspection History**: Persists inspection summaries locally in the browser via `localStorage` and updates dashboard statistics.
- **Pluggable Inference Architecture**:
  - `DemoInferenceEngine`: Uses OpenCV contour detection (with a deterministic grid fallback) to simulate detections across 5 classes (`Grade A`, `Rotten`, `Sprouted`, `Damaged`, `Undersized`).
  - `YOLOInferenceEngine`: Scaffolded interface (`models/onion_detector.onnx`) for future ONNX/YOLO11 integration.
- **Automated Quality Rules**:
  - Calculates Grade A %, URS % (Under-Required Specification: `Undersized` + `Damaged`), Defect %, and class distribution.
  - Assigns lot status:
    - **ACCEPTED**: Grade A ≥ 85%
    - **REVIEW REQUIRED**: 60% ≤ Grade A < 85%
    - **REJECTED**: Grade A < 60%

---

## Tech Stack

- **Backend**: Python, FastAPI, Uvicorn, OpenCV (`opencv-python-headless`), NumPy, `python-multipart`
- **Frontend**: HTML5, CSS3, Vanilla JavaScript, PWA Manifest (`manifest.json`)

---

## Project Structure

```text
Onion_GradeAI/
├── backend/
│   ├── app.py                     # FastAPI application, endpoints & static frontend mount
│   ├── inference/
│   │   ├── base.py                # Abstract InferenceEngine base class
│   │   ├── demo_engine.py         # OpenCV-based deterministic demo inference engine
│   │   └── yolo_engine.py         # Placeholder for ONNX / YOLO11 inference
│   └── services/
│       └── quality_rules.py       # Lot quality metrics & grading thresholds
├── frontend/
│   ├── index.html                 # Main mobile-first UI
│   ├── index_diag.html            # Diagnostic view
│   ├── manifest.json              # PWA manifest
│   ├── sw.js                      # Service worker
│   ├── css/style.css              # Application styles
│   ├── js/app.js                  # Frontend state, camera/upload & API integration
│   └── demo/sample_onion_lot.jpg  # Built-in demo image
├── demo/
│   └── sample_onion_lot.jpg       # Sample onion lot image
├── data/                          # Dataset directory (reserved)
├── models/                        # Model weights directory (reserved)
├── reports/                       # Generated reports directory (reserved)
├── requirements.txt               # Python dependencies
└── run.py                         # Uvicorn server entry point
```

---

## Getting Started

### Prerequisites

- Python 3.10+ (tested with Python 3.11)
- `pip`

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/Samruddhi-S-2005/onion_gradeAI.git
   cd onion_gradeAI
   ```

2. Create and activate a virtual environment:
   ```bash
   # Windows (PowerShell)
   python -m venv venv
   .\venv\Scripts\Activate.ps1

   # macOS / Linux
   python3 -m venv venv
   source venv/bin/activate
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

### Running the Server

Start the FastAPI backend and static frontend server:

```bash
python run.py
```

The server starts on `http://0.0.0.0:8000` with auto-reload enabled. Open `http://localhost:8000` in your browser.

---

## Testing on Android Smartphone over Local Wi-Fi

You can test the prototype on an Android smartphone connected to the same Wi-Fi network as your laptop:

1. **Start the Server** on your laptop:
   ```bash
   python run.py
   ```
2. **Find your Laptop's Local IP Address**:
   - Run `ipconfig` (Windows) or `ifconfig` (macOS/Linux) and note the IPv4 address under your active Wi-Fi adapter (e.g., `192.168.1.5`).
3. **Open the App on Android**:
   - Open Chrome on your Android phone and navigate to `http://<LAPTOP-IP>:8000` (e.g., `http://192.168.1.5:8000`).
4. **Test the Flow**:
   - Tap **Start Inspection** and fill in the lot details.
   - Allow camera permissions when prompted, or choose **Upload Image** / **Use Demo Image**.
   - Review the annotated bounding boxes, quality metrics, and final lot status on your phone.

---

## API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check returning service status (`{"status": "ok", "service": "Onion Grade AI"}`). |
| `POST` | `/api/analyze` | Accepts multipart form data (`image` file and optional `ai_mode`, default `"DEMO"`). Returns detections, class counts, quality metrics, and a base64-encoded annotated JPEG. |

---

## Current Limitations

- Inference currently runs on the backend in **Demo Mode** (`DemoInferenceEngine`).
- `YOLO11` mode (`YOLOInferenceEngine`) is a placeholder and returns HTTP `501` until an ONNX model is connected.
- Offline on-device inference is not yet implemented.
