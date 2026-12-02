import cv2
import numpy as np
import random
from .base import InferenceEngine

class DemoInferenceEngine(InferenceEngine):
    def __init__(self):
        self.classes = ["Grade A", "Rotten", "Sprouted", "Damaged", "Undersized"]
        self.class_probs = [0.75, 0.08, 0.07, 0.06, 0.04]  # Approx distribution
        
    def analyze(self, image: np.ndarray) -> list:
        # To make it deterministic for the SAME image, we use the sum of pixels as seed
        # or simply image shape. Let's use image sum.
        seed_val = int(np.sum(image) % 1000000)
        random.seed(seed_val)
        
        height, width = image.shape[:2]
        
        # Try to find actual contours that might be onions
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        blurred = cv2.GaussianBlur(gray, (15, 15), 0)
        
        # Use adaptive thresholding to find onion-like shapes
        thresh = cv2.adaptiveThreshold(blurred, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, 
                                       cv2.THRESH_BINARY_INV, 11, 2)
        
        # Morphological operations to clean up
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
        closing = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel, iterations=3)
        
        contours, _ = cv2.findContours(closing, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        detections = []
        min_area = (width * height) * 0.005 # At least 0.5% of image area
        max_area = (width * height) * 0.2   # At most 20% of image area
        
        # Sort contours by area descending, take top 60
        valid_contours = [c for c in contours if min_area < cv2.contourArea(c) < max_area]
        valid_contours = sorted(valid_contours, key=cv2.contourArea, reverse=True)[:60]
        
        if len(valid_contours) < 10:
            # Fallback to a deterministic grid if no contours found (e.g. synthetic image)
            return self._generate_grid_detections(width, height)
            
        for c in valid_contours:
            x, y, w, h = cv2.boundingRect(c)
            # Expand box slightly
            padding = int(min(w, h) * 0.1)
            x1 = max(0, x - padding)
            y1 = max(0, y - padding)
            x2 = min(width, x + w + padding)
            y2 = min(height, y + h + padding)
            
            cls = random.choices(self.classes, weights=self.class_probs)[0]
            conf = round(random.uniform(0.75, 0.99), 2)
            
            detections.append({
                "class": cls,
                "confidence": conf,
                "bbox": [x1, y1, x2, y2]
            })
            
        return detections
        
    def _generate_grid_detections(self, width: int, height: int) -> list:
        # Fallback grid generator
        detections = []
        rows = 6
        cols = 8
        cell_w = width // cols
        cell_h = height // rows
        
        for r in range(rows):
            for c in range(cols):
                # Skip some to make it look organic
                if random.random() < 0.2:
                    continue
                
                offset_x = random.randint(-10, 10)
                offset_y = random.randint(-10, 10)
                
                x1 = max(0, c * cell_w + 10 + offset_x)
                y1 = max(0, r * cell_h + 10 + offset_y)
                x2 = min(width, (c + 1) * cell_w - 10 + offset_x)
                y2 = min(height, (r + 1) * cell_h - 10 + offset_y)
                
                cls = random.choices(self.classes, weights=self.class_probs)[0]
                conf = round(random.uniform(0.75, 0.99), 2)
                
                detections.append({
                    "class": cls,
                    "confidence": conf,
                    "bbox": [x1, y1, x2, y2]
                })
        return detections
