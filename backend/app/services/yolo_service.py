from pathlib import Path
from typing import Any

from ultralytics import YOLO


# ============================================================
# MODEL PATH
# ============================================================

BASE_DIR = Path(__file__).resolve().parents[1]

MODEL_PATH = BASE_DIR / "models" / "yolo11s_interview_best.pt"


# ============================================================
# YOLO SERVICE
# ============================================================

class YOLOService:

    def __init__(self) -> None:
        if not MODEL_PATH.exists():
            raise FileNotFoundError(
                f"YOLO model not found:\n{MODEL_PATH}"
            )

        print("=" * 70)
        print("LOADING YOLO MODEL")
        print("=" * 70)
        print(f"Model path: {MODEL_PATH}")

        self.model = YOLO(str(MODEL_PATH))

        print("YOLO model loaded successfully.")
        print(f"Classes: {self.model.names}")
        print("=" * 70)

    def detect(
        self,
        image: Any,
        confidence: float = 0.30
    ) -> list[dict[str, Any]]:

        if image is None:
            return []

        results = self.model.predict(
            source=image,
            imgsz=640,
            conf=confidence,
            verbose=False
        )

        if not results:
            return []

        result = results[0]

        if result.boxes is None:
            return []

        detections = []

        for box in result.boxes:

            class_id = int(box.cls[0].item())
            score = float(box.conf[0].item())

            x1, y1, x2, y2 = (
                box.xyxy[0]
                .detach()
                .cpu()
                .tolist()
            )

            # Compatible avec dict OU list
            names = self.model.names

            if isinstance(names, dict):
                class_name = names.get(
                    class_id,
                    str(class_id)
                )
            else:
                class_name = names[class_id]

            detections.append({
                "class_id": class_id,
                "class_name": class_name,
                "confidence": round(score, 4),
                "bbox": [
                    round(float(x1), 2),
                    round(float(y1), 2),
                    round(float(x2), 2),
                    round(float(y2), 2)
                ]
            })

        return detections


# ============================================================
# GLOBAL INSTANCE
# ============================================================

yolo_service = YOLOService()