from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import cv2
import numpy as np
import io

from .inference.demo_engine import DemoInferenceEngine
from .services.quality_rules import calculate_quality_metrics

app = FastAPI(title="Onion Grade AI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize engines
demo_engine = DemoInferenceEngine()
# yolo_engine = YOLOInferenceEngine()

@app.get("/api/health")
async def health_check():
    return {
        "status": "ok",
        "service": "Onion Grade AI"
    }

# Startup check: Verify demo image can be decoded
demo_img_path = "frontend/demo/sample_onion_lot.jpg"
import os
if os.path.exists(demo_img_path):
    test_img = cv2.imread(demo_img_path)
    if test_img is None:
        print(f"WARNING: OpenCV failed to decode the demo image at {demo_img_path}. It might not be a genuine JPEG.")
    else:
        print(f"Startup check passed: Demo image decoded successfully. Shape: {test_img.shape}")
else:
    print(f"WARNING: Demo image not found at {demo_img_path}")

@app.post("/api/analyze")
async def analyze_image(
    image: UploadFile = File(...),
    ai_mode: str = Form("DEMO")
):
    try:
        contents = await image.read()
        
        print("Received filename:", image.filename)
        print("Received content type:", image.content_type)
        print("Received bytes:", len(contents))
        
        if len(contents) == 0:
            raise HTTPException(status_code=400, detail="Empty image file received")
            
        if not image.content_type.startswith("image/"):
            raise HTTPException(status_code=400, detail=f"Invalid content type: {image.content_type}")
            
        nparr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if img is None:
            raise HTTPException(status_code=400, detail="Invalid image file - cv2.imdecode failed")

        # Select engine
        if ai_mode == "YOLO11":
            return JSONResponse(status_code=501, content={"detail": "YOLO11 Model not yet connected."})
        else:
            engine = demo_engine
            detections = engine.analyze(img)
            
        metrics = calculate_quality_metrics(detections)
        
        # Draw bounding boxes for annotated_image
        annotated_img = img.copy()
        for d in detections:
            x1, y1, x2, y2 = d["bbox"]
            cls = d["class"]
            conf = d["confidence"]
            cv2.rectangle(annotated_img, (x1, y1), (x2, y2), (0, 255, 0), 2)
            cv2.putText(annotated_img, f"{cls} {conf:.2f}", (x1, max(0, y1 - 5)), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
            
        _, buffer = cv2.imencode('.jpg', annotated_img)
        import base64
        annotated_b64 = base64.b64encode(buffer).decode('utf-8')
        
        return {
            "detections": detections,
            "counts": metrics.get("class_distribution", {}),
            "metrics": metrics,
            "annotated_image": f"data:image/jpeg;base64,{annotated_b64}",
            "ai_mode": ai_mode
        }
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

# Mount static frontend
app.mount("/", StaticFiles(directory="frontend", html=True), name="frontend")
