
from fastapi import APIRouter, UploadFile, File, HTTPException

import cv2
import numpy as np

from app.services.yolo_service import yolo_service


router = APIRouter(
    prefix="/yolo",
    tags=["YOLO"]
)


@router.post("/test")
async def test_yolo(
    image: UploadFile = File(...)
):
    # Vérification du type
    allowed_types = {
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
    }

    if image.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Image JPEG, PNG ou WEBP uniquement"
        )

    # Lire le fichier
    image_bytes = await image.read()

    if not image_bytes:
        raise HTTPException(
            status_code=400,
            detail="Image vide"
        )

    # Bytes -> NumPy
    image_array = np.frombuffer(
        image_bytes,
        dtype=np.uint8
    )

    # NumPy -> OpenCV
    frame = cv2.imdecode(
        image_array,
        cv2.IMREAD_COLOR
    )

    if frame is None:
        raise HTTPException(
            status_code=400,
            detail="Impossible de décoder l'image"
        )

    # YOLO
    detections = yolo_service.detect(
        image=frame,
        confidence=0.30
    )

    # Résumé
    persons = [
        d for d in detections
        if d["class_name"] == "person"
    ]

    phones = [
        d for d in detections
        if d["class_name"] == "phone"
    ]

    laptops = [
        d for d in detections
        if d["class_name"] == "laptop"
    ]

    books = [
        d for d in detections
        if d["class_name"] == "book"
    ]

    return {
        "status": "success",
        "detections": detections,
        "summary": {
            "persons": len(persons),
            "phones": len(phones),
            "laptops": len(laptops),
            "books": len(books),
        }
    }

