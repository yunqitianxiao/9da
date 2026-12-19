"""Lightweight foreground mask extraction for the live camera overlay.

The optional Ultralytics path follows the public result shape used by the
upstream project: instance masks are read from ``result.masks.data`` and
semantic maps from ``result.semantic_mask.data``.  OpenCV GrabCut remains the
zero-install fallback so the camera flow still works when no segmentation
model has been configured.
"""

from __future__ import annotations

import os
from typing import Any


class MaskSegmenter:
    """Produce a binary foreground mask inside the detected face region."""

    def __init__(self, cv2: Any, np: Any) -> None:
        self.cv2 = cv2
        self.np = np
        self.backend = "grabcut"
        self.model = None
        model_path = os.environ.get("JIUDA_SEGMENT_MODEL", "").strip()
        if model_path:
            try:
                from ultralytics import YOLO

                self.model = YOLO(model_path)
                self.backend = "ultralytics-instance"
            except Exception:
                # An optional model must never prevent the camera from starting.
                self.model = None

    def _model_mask(self, frame: Any, box: Any) -> Any:
        if self.model is None:
            return None
        cv2, np = self.cv2, self.np
        try:
            result = self.model(frame, verbose=False)[0]
            height, width = frame.shape[:2]
            x, y, w, h = [float(value) for value in box]
            target = np.zeros((height, width), dtype=np.uint8)
            hint_x1 = max(0, int(x - w * 0.22))
            hint_y1 = max(0, int(y - h * 0.22))
            hint_x2 = min(width, int(x + w * 1.22))
            hint_y2 = min(height, int(y + h * 1.22))

            def restrict_to_hint(mask: Any) -> Any:
                hint = np.zeros((height, width), dtype=np.uint8)
                hint[hint_y1:hint_y2, hint_x1:hint_x2] = 255
                return self.cv2.bitwise_and(mask, hint)

            masks = getattr(result, "masks", None)
            if masks is not None and getattr(masks, "data", None) is not None:
                data = masks.data.cpu().numpy()
                boxes = getattr(getattr(result, "boxes", None), "xyxy", None)
                classes = getattr(getattr(result, "boxes", None), "cls", None)
                boxes = boxes.cpu().numpy() if boxes is not None else None
                classes = classes.cpu().numpy() if classes is not None else None
                candidates = range(len(data))
                if classes is not None:
                    person = [i for i, value in enumerate(classes) if int(value) == 0]
                    candidates = person or candidates
                best_index, best_overlap = None, 0.0
                for index in candidates:
                    if boxes is None:
                        overlap = 1.0
                    else:
                        bx, by, bx2, by2 = boxes[index]
                        ix1, iy1 = max(x, bx), max(y, by)
                        ix2, iy2 = min(x + w, bx2), min(y + h, by2)
                        overlap = max(0.0, ix2 - ix1) * max(0.0, iy2 - iy1)
                    if overlap > best_overlap:
                        best_index, best_overlap = index, overlap
                if best_index is not None:
                    mask = (data[best_index] > 0.5).astype(np.uint8) * 255
                    mask = cv2.resize(mask, (width, height), interpolation=cv2.INTER_NEAREST)
                    return restrict_to_hint(mask)

            semantic = getattr(result, "semantic_mask", None)
            semantic_data = getattr(semantic, "data", None)
            if semantic_data is not None:
                values = semantic_data.cpu().numpy()
                if values.ndim >= 3:
                    values = values[0]
                mask = (values > 0).astype(np.uint8) * 255
                return restrict_to_hint(
                    cv2.resize(mask, (width, height), interpolation=cv2.INTER_NEAREST)
                )
        except Exception:
            return None
        return None

    def _grabcut_mask(self, frame: Any, box: Any) -> Any:
        cv2, np = self.cv2, self.np
        height, width = frame.shape[:2]
        x, y, w, h = [int(round(float(value))) for value in box]
        if w < 12 or h < 12:
            return None
        pad_x, pad_y = max(2, int(w * 0.08)), max(2, int(h * 0.08))
        x1, y1 = max(0, x - pad_x), max(0, y - pad_y)
        x2, y2 = min(width, x + w + pad_x), min(height, y + h + pad_y)
        rw, rh = x2 - x1, y2 - y1
        if rw < 12 or rh < 12:
            return None
        try:
            local = frame[y1:y2, x1:x2]
            mask = np.full((rh, rw), cv2.GC_PR_BGD, dtype=np.uint8)
            inner_x, inner_y = max(1, pad_x // 2), max(1, pad_y // 2)
            inner_w = max(2, rw - inner_x * 2)
            inner_h = max(2, rh - inner_y * 2)
            mask[inner_y:inner_y + inner_h, inner_x:inner_x + inner_w] = cv2.GC_PR_FGD
            bgd_model = np.zeros((1, 65), dtype=np.float64)
            fgd_model = np.zeros((1, 65), dtype=np.float64)
            cv2.grabCut(local, mask, None, bgd_model, fgd_model, 2, cv2.GC_INIT_WITH_MASK)
            local_mask = np.where(
                (mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0
            ).astype(np.uint8)
            full = np.zeros((height, width), dtype=np.uint8)
            full[y1:y2, x1:x2] = local_mask
            kernel = np.ones((3, 3), dtype=np.uint8)
            full = cv2.morphologyEx(full, cv2.MORPH_OPEN, kernel)
            full = cv2.morphologyEx(full, cv2.MORPH_CLOSE, kernel)
            return full
        except Exception:
            return None

    def mask(self, frame: Any, box: Any) -> Any:
        """Return a uint8 mask or ``None`` when segmentation is unavailable."""
        model_mask = self._model_mask(frame, box)
        return model_mask if model_mask is not None else self._grabcut_mask(frame, box)

    def polygon(self, mask: Any, frame_shape: tuple[int, ...], limit: int = 64) -> list[list[float]]:
        """Convert the largest mask contour to normalized points for the UI."""
        if mask is None:
            return []
        cv2 = self.cv2
        height, width = frame_shape[:2]
        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        if not contours:
            return []
        contour = max(contours, key=cv2.contourArea)
        if cv2.contourArea(contour) < 24:
            return []
        epsilon = max(1.0, 0.012 * cv2.arcLength(contour, True))
        points = cv2.approxPolyDP(contour, epsilon, True).reshape(-1, 2)
        if len(points) > limit:
            step = max(1, len(points) // limit)
            points = points[::step][:limit]
        return [
            [round(max(0.0, min(1.0, float(x) / width)), 4),
             round(max(0.0, min(1.0, float(y) / height)), 4)]
            for x, y in points
        ]
