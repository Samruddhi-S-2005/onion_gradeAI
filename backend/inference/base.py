from abc import ABC, abstractmethod
import numpy as np

class InferenceEngine(ABC):
    @abstractmethod
    def analyze(self, image: np.ndarray) -> list:
        """
        Analyze an image and return detections.
        
        Args:
            image (np.ndarray): OpenCV image array.
            
        Returns:
            list: List of detection dictionaries:
                  [{"class": "Grade A", "confidence": 0.95, "bbox": [x1, y1, x2, y2]}, ...]
        """
        pass
