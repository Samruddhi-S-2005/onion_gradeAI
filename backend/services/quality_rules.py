# backend/services/quality_rules.py

def calculate_quality_metrics(detections: list) -> dict:
    total_onions = len(detections)
    if total_onions == 0:
        return {
            "total_detected": 0,
            "grade_a_count": 0,
            "defect_count": 0,
            "grade_a_percent": 0.0,
            "urs_percent": 0.0,
            "defect_percent": 0.0,
            "class_distribution": {},
            "status": "REJECTED"
        }

    class_counts = {
        "Grade A": 0,
        "Rotten": 0,
        "Sprouted": 0,
        "Damaged": 0,
        "Undersized": 0
    }

    for det in detections:
        cls_name = det.get("class", "Grade A")
        if cls_name in class_counts:
            class_counts[cls_name] += 1

    grade_a_count = class_counts["Grade A"]
    defects_count = total_onions - grade_a_count

    grade_a_percent = (grade_a_count / total_onions) * 100
    defect_percent = (defects_count / total_onions) * 100
    
    # Example logic for URS (Under-Required Specification): 
    # URS might be Undersized + Damaged
    urs_count = class_counts["Undersized"] + class_counts["Damaged"]
    urs_percent = (urs_count / total_onions) * 100

    # Determine Status
    if grade_a_percent >= 85:
        status = "ACCEPTED"
    elif grade_a_percent >= 60:
        status = "REVIEW REQUIRED"
    else:
        status = "REJECTED"

    return {
        "total_detected": total_onions,
        "grade_a_count": grade_a_count,
        "defect_count": defects_count,
        "grade_a_percent": round(grade_a_percent, 1),
        "urs_percent": round(urs_percent, 1),
        "defect_percent": round(defect_percent, 1),
        "class_distribution": class_counts,
        "status": status
    }
