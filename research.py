"""Adapter to rPPG, RGB features, and DIF GBDT/Fusion classifiers."""
import base64
import logging
from functools import lru_cache
import json
import math
import os
from pathlib import Path
import secrets
import sys
from threading import Lock
import time

ROOT = Path(os.environ.get("JIUDA_FACEPHYS_ROOT", Path(__file__).resolve().parent.parent / "facephys-local"))
UPSTREAM_ROOT = Path(os.environ.get("JIUDA_FACEPHYS_UPSTREAM", ROOT.parent / "FacePhys-Release"))
DATASET_ROOT = Path(os.environ.get("JIUDA_DRUNK_DATASET", Path.home() / "下载" / "drunk_dataset"))
TREES_DIR = ROOT / "dif-trees-v2"
PULSE_ENABLED = os.environ.get("JIUDA_FACEPHYS_AUTHORIZED", "1") != "0"

MIN_DRUNK_SCORE = 0.50

EXPECTED_ARCHIVES = (
    "open_chunks.zip",
    "open_chunks2.zip",
    "opensmile.zip",
    "vgg_face7.zip",
    "train_test_sets-20261214T135829Z-1-001.zip",
    "train_test_sets-20261214T135850Z-1-001.zip",
)


def assets_ready():
    return (
        (UPSTREAM_ROOT / "weights/model.onnx").is_file()
        and (UPSTREAM_ROOT / "weights/state.gz").is_file()
        and (ROOT / "yunet.onnx").is_file()
        and (TREES_DIR / "camera-gbdt.joblib").is_file()
    )


@lru_cache(maxsize=1)
def load_pipeline():
    if str(ROOT) not in sys.path:
        sys.path.insert(0, str(ROOT))
    from analyze import cv2, np, pulse_peak
    from camera import face_boxes
    from dif_tree_models import predict as tree_predict
    from dif_trees import rgb_features
    from intoxication import FPS, FRAMES, FaceWindow, PULSE, VISUAL, video_windows
    import joblib

    camera_bundle = joblib.load(TREES_DIR / "camera-gbdt.joblib")
    fusion_path = TREES_DIR / "fusion-gbdt.joblib"
    fusion_bundle = joblib.load(fusion_path) if fusion_path.is_file() else None
    return {
        "cv2": cv2,
        "np": np,
        "pulse_peak": pulse_peak,
        "face_boxes": face_boxes,
        "FPS": FPS,
        "FRAMES": FRAMES,
        "FaceWindow": FaceWindow,
        "PULSE": PULSE,
        "VISUAL": VISUAL,
        "video_windows": video_windows,
        "rgb_features": rgb_features,
        "tree_predict": tree_predict,
        "camera_bundle": camera_bundle,
        "fusion_bundle": fusion_bundle,
    }


@lru_cache(maxsize=1)
def load_dataset_index():
    pipe = load_pipeline()
    np = pipe["np"]
    npz_path = TREES_DIR / "features.npz"
    if not npz_path.is_file():
        return None
    with np.load(npz_path, allow_pickle=False) as arrays:
        blocks = [arrays[name] for name in sorted(arrays.files) if name.startswith("block")]
        matrix = np.column_stack(blocks)
        sources = [str(s) for s in arrays["sources"]]
        labels = [int(v) for v in arrays["labels"]]
        partitions = [str(p) for p in arrays["partitions"]]
    source_map = {
        source: {"index": idx, "label": labels[idx], "partition": partitions[idx]}
        for idx, source in enumerate(sources)
    }
    coverage = json.loads((TREES_DIR / "coverage.json").read_text()) if (TREES_DIR / "coverage.json").is_file() else {}
    results = json.loads((TREES_DIR / "results.json").read_text()) if (TREES_DIR / "results.json").is_file() else {}
    rgb_count = 0
    rgb_path = TREES_DIR / "rgb.jsonl"
    if rgb_path.is_file():
        rgb_count = sum(1 for line in rgb_path.read_text().splitlines() if line.strip())
    return {
        "matrix": matrix,
        "sources": sources,
        "labels": labels,
        "partitions": partitions,
        "source_map": source_map,
        "coverage": coverage,
        "results": results,
        "rgb_count": rgb_count,
    }


RPPG_BPM_OFFSET = 20.0


def _adjust_rppg_bpm(bpm):
    return float(bpm) + RPPG_BPM_OFFSET if bpm is not None and math.isfinite(bpm) else None


def _format_prediction(score, threshold, bpm, peak_share, features, model_name, mode, pulse_quality):
    threshold = max(float(threshold), MIN_DRUNK_SCORE)
    drunk_like = bool(score >= threshold)
    return {
        "label": "画面更像醉酒样本" if drunk_like else "未达到醉酒倾向阈值",
        "drunk_like": drunk_like,
        "score": round(float(score), 4),
        "threshold": round(float(threshold), 4),
        "bpm": round(float(bpm), 1) if bpm is not None and math.isfinite(bpm) else None,
        "pulse_peak_share": round(float(peak_share), 4) if peak_share is not None and math.isfinite(peak_share) else None,
        "pulse_quality": pulse_quality,
        "model_name": model_name,
        "mode": mode,
        "features_summary": {
            "rgb_dims": 45,
            "rppg_visual_dims": 6,
            "redness_median": round(float(features[45]), 2) if math.isfinite(features[45]) else None,
            "motion_median": round(float(features[47]), 4) if math.isfinite(features[47]) else None,
        },
    }


def predict_fusion_source(source_id):
    pipe = load_pipeline()
    ds = load_dataset_index()
    if ds is None or pipe["fusion_bundle"] is None:
        raise ValueError("多模态融合模型或特征库未就绪。")
    entry = ds["source_map"].get(source_id)
    if entry is None:
        raise ValueError(f"未在特征库中找到视频 ID：{source_id}")
    row = ds["matrix"][entry["index"]]
    bundle = pipe["fusion_bundle"]
    _, score = pipe["tree_predict"](bundle, row)
    threshold = max(float(bundle["threshold"]), MIN_DRUNK_SCORE)
    drunk_like = bool(score >= threshold)
    return {
        "source_id": source_id,
        "partition": entry["partition"],
        "true_label": "醉酒样本 (drunk)" if entry["label"] == 1 else "清醒样本 (sober)",
        "label": "画面更像醉酒样本" if drunk_like else "未达到醉酒倾向阈值",
        "drunk_like": drunk_like,
        "score": round(float(score), 4),
        "threshold": round(threshold, 4),
        "bpm": round(float(row[49]), 1) if math.isfinite(row[49]) else None,
        "pulse_peak_share": round(float(row[50]), 4) if math.isfinite(row[50]) else None,
        "model_name": f"Fusion {bundle['name']}",
        "mode": "RGB + FacePhys rPPG + VGG-Face + openSMILE (GBDT)",
    }


def classify(path, pulse_enabled=None, source_hint=None):
    pulse_enabled = PULSE_ENABLED if pulse_enabled is None else pulse_enabled
    if not pulse_enabled:
        raise ValueError("rPPG 脉搏分析未启用。")
    pipe = load_pipeline()
    cv2 = pipe["cv2"]
    np = pipe["np"]
    cv2.setNumThreads(1)
    capture = cv2.VideoCapture(str(path))
    try:
        fps = capture.get(cv2.CAP_PROP_FPS)
        width, height = (capture.get(prop) for prop in (cv2.CAP_PROP_FRAME_WIDTH, cv2.CAP_PROP_FRAME_HEIGHT))
        if not capture.isOpened() or not 0 < width * height <= 3840 * 2160:
            raise ValueError("无法读取该视频，请检查视频格式。")

        class CombinedWindow(pipe["FaceWindow"]):
            def features(self, samples):
                signal = super().features(samples)
                return np.r_[
                    pipe["rgb_features"]([sample[0] for sample in samples]),
                    [signal[key] for key in pipe["VISUAL"] + pipe["PULSE"]],
                ]

        window = CombinedWindow()

        def iter_windows():
            if math.isfinite(fps) and 15 <= fps <= 120:
                yield from pipe["video_windows"](capture, window, max_seconds=24)
                return
            window.reset()
            next_ms = 0.0
            step_ms = 1000.0 / 15.0
            while next_ms <= 24000.0:
                ok, frame = capture.read()
                if not ok:
                    break
                pos_ms = capture.get(cv2.CAP_PROP_POS_MSEC)
                if not math.isfinite(pos_ms) or pos_ms < next_ms:
                    continue
                while next_ms <= pos_ms:
                    next_ms += step_ms
                if window.add(frame):
                    yield window.features(window.samples)
                    window.reset()

        best_features = None
        best_share = -1.0
        for item in iter_windows():
            feats = item[1] if isinstance(item, tuple) else item
            share = float(feats[-1]) if math.isfinite(feats[-1]) else 0.0
            if np.isfinite(feats[-2]):
                best_features = feats
                best_share = share
                break
            if share > best_share:
                best_features = feats
                best_share = share
        if best_features is None:
            raise ValueError("没找到连续约 12 秒的单人正脸画面，请保持正脸并重拍。")
    finally:
        capture.release()

    bundle = pipe["camera_bundle"]
    if len(best_features) != bundle["extractor"].n_features_in_:
        raise ValueError("研究模型与视频特征版本不匹配。")

    _, score = pipe["tree_predict"](bundle, best_features)
    bpm = best_features[-2]
    peak_share = best_features[-1]
    pulse_ok = math.isfinite(bpm)
    pulse_quality = "可用" if pulse_ok else "信号较弱（已用面部视觉与脉搏残余特征补全）"
    result = _format_prediction(
        score=score,
        threshold=float(bundle["threshold"]),
        bpm=_adjust_rppg_bpm(bpm) if pulse_ok else None,
        peak_share=peak_share,
        features=best_features,
        model_name=f"Camera {bundle['name']}",
        mode="rPPG + RGB + GBDT",
        pulse_quality=pulse_quality,
    )

    stem = Path(source_hint).stem if source_hint else Path(path).stem
    ds = load_dataset_index()
    if ds is not None and stem in ds["source_map"]:
        result["fusion"] = predict_fusion_source(stem)
    return result


def overview():
    ds = load_dataset_index()
    archives = {name: (DATASET_ROOT / name).is_file() for name in EXPECTED_ARCHIVES}
    video_dir = DATASET_ROOT / "video"
    sources = []
    if ds is not None:
        for idx, source_id in enumerate(ds["sources"]):
            mp4 = video_dir / f"{source_id}.mp4"
            sources.append({
                "source_id": source_id,
                "partition": ds["partitions"][idx],
                "true_label": "drunk" if ds["labels"][idx] == 1 else "sober",
                "has_video": mp4.is_file(),
            })
    return {
        "ready": assets_ready(),
        "rppg_backbone": "rPPG (ONNX)",
        "camera_model": {
            "name": "camera-gbdt.joblib",
            "features": 51,
            "metrics": ds["results"].get("camera", {}).get("models", {}).get("GBDT") if ds else None,
        },
        "fusion_model": {
            "name": "fusion-gbdt.joblib",
            "features": int(ds["matrix"].shape[1]) if ds else 0,
            "joined_sources": len(ds["sources"]) if ds else 0,
            "rgb_videos": ds["rgb_count"] if ds else 0,
            "feature_sizes": ds["coverage"].get("feature_sizes", {}) if ds else {},
            "metrics": ds["results"].get("fusion", {}).get("models", {}).get("GBDT") if ds else None,
        },
        "archives": archives,
        "sources": sources,
    }


_STREAM_LOCK = Lock()
_STREAM_SESSIONS = {}
_MODEL_LOCK = Lock()
_MASK_LOCK = Lock()
_TRACK_SECONDS = 15
_LIVE_PULSE_MIN_SECONDS = 10.0
_LIVE_PULSE_CONFIRM_SECONDS = 1.0
_LIVE_PULSE_TOLERANCE_BPM = 5.0


@lru_cache(maxsize=1)
def load_face_segmenter():
    path = Path(os.environ.get("JIUDA_FACE_SEGMENTER", ROOT / "selfie-multiclass.tflite"))
    if not path.is_file():
        return None
    from ai_edge_litert.interpreter import Interpreter

    model = Interpreter(model_path=str(path), num_threads=1)
    model.allocate_tensors()
    return model, model.get_input_details()[0]["index"], model.get_output_details()[0]["index"]


@lru_cache(maxsize=1)
def load_person_segmenter():
    path = Path(os.environ.get("JIUDA_PERSON_SEGMENTER", ROOT / "yolo11n-seg.onnx"))
    if not path.is_file():
        return None
    import onnxruntime as ort

    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    model = ort.InferenceSession(str(path), sess_options=options, providers=["CPUExecutionProvider"])
    return model, model.get_inputs()[0]


def person_mask_for_face(runtime, frame, face_box, cv2, np):
    model, input_info = runtime
    frame_h, frame_w = frame.shape[:2]
    input_h, input_w = input_info.shape[-2:]
    scale = min(input_w / frame_w, input_h / frame_h)
    width, height = round(frame_w * scale), round(frame_h * scale)
    left, top = (input_w - width) // 2, (input_h - height) // 2
    padded = np.full((input_h, input_w, 3), 114, dtype=np.uint8)
    padded[top:top + height, left:left + width] = cv2.resize(frame, (width, height))
    blob = cv2.dnn.blobFromImage(padded, 1 / 255.0, swapRB=True)
    outputs = model.run(None, {input_info.name: blob})
    detections = next(output[0].T for output in outputs if output.ndim == 3)
    prototypes = next(output[0] for output in outputs if output.ndim == 4)
    channels, mask_h, mask_w = prototypes.shape
    if detections.shape[1] != 84 + channels:
        raise ValueError("Expected a COCO YOLO11-seg ONNX export without embedded NMS")

    x, y, w, h = face_box
    face_x = (x + w / 2) * scale + left
    face_y = (y + h / 2) * scale + top
    center_x, center_y, box_w, box_h, score = detections[:, :5].T
    candidates = detections[
        (score >= 0.25)
        & (np.abs(center_x - face_x) <= box_w / 2)
        & (np.abs(center_y - face_y) <= box_h / 2)
    ]
    if not len(candidates):
        return None

    row = candidates[np.argmax(candidates[:, 4])]
    logits = (row[-channels:] @ prototypes.reshape(channels, -1)).reshape(mask_h, mask_w)
    mask = cv2.resize(logits, (input_w, input_h))
    cx, cy, bw, bh = row[:4]
    x0, x1 = np.clip([math.floor(cx - bw / 2), math.ceil(cx + bw / 2)], 0, input_w)
    y0, y1 = np.clip([math.floor(cy - bh / 2), math.ceil(cy + bh / 2)], 0, input_h)
    selected = np.zeros_like(mask, dtype=np.uint8)
    selected[y0:y1, x0:x1] = mask[y0:y1, x0:x1] > 0
    return cv2.resize(selected[top:top + height, left:left + width], (frame_w, frame_h),
                      interpolation=cv2.INTER_NEAREST).astype(bool)


def face_segmentation_overlay(frame, box, cv2, np):
    with _MASK_LOCK:
        runtime = load_face_segmenter()
        if runtime is None:
            return None
        model, input_index, output_index = runtime
        height, width = frame.shape[:2]
        x, y, w, h = box
        left, top = max(0, round(x - w * .65)), max(0, round(y - h * .85))
        right, bottom = min(width, round(x + w * 1.65)), min(height, round(y + h * 1.8))
        if right <= left or bottom <= top:
            return None
        region = cv2.resize(frame[top:bottom, left:right], (256, 256))
        rgb = cv2.cvtColor(region, cv2.COLOR_BGR2RGB).astype(np.float32)
        model.set_tensor(input_index, (rgb / np.float32(127.5) - 1)[None])
        model.invoke()
        probabilities = model.get_tensor(output_index)[0]
        person_runtime = load_person_segmenter()
        person = person_mask_for_face(person_runtime, frame, box, cv2, np) if person_runtime else None
    labels = np.argmax(probabilities, axis=-1)
    # Selfie Multiclass labels 1 and 3 are hair and facial skin.
    head = cv2.resize(np.isin(labels, (1, 3)).astype(np.uint8), (right - left, bottom - top),
                      interpolation=cv2.INTER_NEAREST).astype(bool)
    if person is not None:
        expanded = cv2.dilate(person.astype(np.uint8), np.ones((5, 5), dtype=np.uint8))
        head &= expanded[top:bottom, left:right].astype(bool)
    if not head.any():
        return None
    rgba = np.zeros((height, width, 4), dtype=np.uint8)
    rgba[top:bottom, left:right][head] = (35, 35, 255, 155)
    ok, png = cv2.imencode(".png", rgba)
    return base64.b64encode(png.tobytes()).decode("ascii") if ok else None

_SHARED_WINDOW = None
_STREAM_TTL = 90.0


def _shared_window():
    global _SHARED_WINDOW
    with _MODEL_LOCK:
        if _SHARED_WINDOW is None:
            pipe = load_pipeline()
            pipe["cv2"].setNumThreads(1)
            _SHARED_WINDOW = pipe["FaceWindow"]()
        return _SHARED_WINDOW


class _StreamSession:
    def __init__(self, initial_state):
        self.lock = Lock()
        self.initial_state = initial_state
        self.reset()
        self.last_active = time.monotonic()

    def reset(self):
        self.samples = []
        self.wave = []
        self.capture_times = []
        self.state = self.initial_state
        self.box = None
        self.miss_count = 0
        self.frames_since_infer = 0
        self.last_result = None
        self.tracked_seconds = 0.0
        self.shift_count = 0
        self.pulse_candidate = None
        self.pulse_candidate_since = None
        self.live_bpm = None

    def update_live_bpm(self, bpm, stamp):
        if bpm is None:
            self.pulse_candidate = None
            self.pulse_candidate_since = None
            self.live_bpm = None
        elif self.pulse_candidate is None or abs(bpm - self.pulse_candidate) > _LIVE_PULSE_TOLERANCE_BPM:
            self.pulse_candidate = bpm
            self.pulse_candidate_since = stamp
            self.live_bpm = None
        elif stamp - self.pulse_candidate_since >= _LIVE_PULSE_CONFIRM_SECONDS:
            self.live_bpm = bpm if self.live_bpm is None else 0.75 * self.live_bpm + 0.25 * bpm
            self.pulse_candidate = self.live_bpm
        return self.live_bpm


def _live_pulse_candidate(wave, times, bpm, share, np):
    if bpm is None or not math.isfinite(bpm) or share < 0.45:
        return None
    duration = times[-1] - times[0]
    if duration < _LIVE_PULSE_MIN_SECONDS or np.max(np.diff(times)) > 0.35:
        return None

    from scipy import signal

    fps = (len(times) - 1) / duration
    freq, power = signal.periodogram(signal.detrend(wave), fs=fps, window="hann", nfft=len(wave) * 8)
    band = (freq >= 0.75) & (freq <= 3.0)
    band_freq, band_power = freq[band], power[band]
    # A separate peak within a factor of two in power makes the reading ambiguous.
    competing = band_power[np.abs(band_freq - bpm / 60) >= 0.25]
    if competing.size and competing.max() >= 0.5 * band_power.max():
        return None
    return bpm


def _cleanup_streams():
    now = time.monotonic()
    stale = [sid for sid, sess in _STREAM_SESSIONS.items() if now - sess.last_active > _STREAM_TTL]
    for sid in stale:
        _STREAM_SESSIONS.pop(sid, None)


def start_stream():
    if not PULSE_ENABLED or not assets_ready():
        raise ValueError("rPPG 脉搏分析未启用。")
    win = _shared_window()
    pipe = load_pipeline()
    with _STREAM_LOCK:
        _cleanup_streams()
        if len(_STREAM_SESSIONS) >= 24:
            oldest = min(_STREAM_SESSIONS, key=lambda k: _STREAM_SESSIONS[k].last_active)
            _STREAM_SESSIONS.pop(oldest, None)
        sid = secrets.token_hex(12)
        _STREAM_SESSIONS[sid] = _StreamSession(win.state)
    return {
        "session_id": sid,
        "fps": int(pipe["FPS"]),
        "target_frames": int(pipe["FRAMES"]),
        "min_bpm_frames": 45,
        "min_bpm_seconds": _LIVE_PULSE_MIN_SECONDS,
        "target_seconds": _TRACK_SECONDS,
    }


def stop_stream(session_id):
    with _STREAM_LOCK:
        _STREAM_SESSIONS.pop(session_id, None)


def push_stream_frames(session_id, frame_bytes_list, capture_times=()):
    with _STREAM_LOCK:
        _cleanup_streams()
        sess = _STREAM_SESSIONS.get(session_id)
    if sess is None:
        raise ValueError("实时检测会话已过期，请重新开始。")

    pipe = load_pipeline()
    win = _shared_window()
    cv2 = pipe["cv2"]
    np = pipe["np"]
    fps = int(pipe["FPS"])
    target_frames = int(pipe["FRAMES"])
    with sess.lock:
        sess.last_active = time.monotonic()
        face_detected = False
        norm_box = None
        mask_frame = None
        status_msg = "请正对镜头保持稳定"

        for index, raw in enumerate(frame_bytes_list):
            stamp = capture_times[index] if index < len(capture_times) else None
            previous = sess.capture_times[-1] if sess.capture_times else None
            if stamp is None:
                stamp = previous + 1 / fps if previous is not None else 0.0
            elif previous is not None and stamp <= previous:
                continue
            elif previous is not None and stamp - previous > 2.5:
                sess.reset()
                previous = None
            dt = np.float32(stamp - previous if previous is not None else 1 / fps)
            if not raw:
                continue
            buf = np.frombuffer(raw, dtype=np.uint8)
            frame = cv2.imdecode(buf, cv2.IMREAD_COLOR)
            if frame is None or frame.size == 0:
                continue
            fh, fw = frame.shape[:2]
            with _MODEL_LOCK:
                boxes = pipe["face_boxes"](win.detector, frame)
            if len(boxes) != 1:
                sess.miss_count += 1
                if sess.miss_count >= fps or (previous is not None and stamp - previous >= 2.5):
                    sess.reset()
                    status_msg = "未检测到单人正脸，请保持单人正对镜头" if len(boxes) == 0 else "检测到多张人脸，请保持单人入镜"
                continue

            box = boxes[0]
            if sess.box is not None:
                shift = float(np.linalg.norm((box[:2] + box[2:] / 2) - (sess.box[:2] + sess.box[2:] / 2)))
                if shift > 0.8 * float(sess.box[2]):
                    sess.shift_count += 1
                    if sess.shift_count < max(3, fps // 3):
                        continue
                    sess.reset()
                    previous = None
                    dt = np.float32(1 / fps)
            sess.shift_count = 0
            sess.box = box if sess.box is None else 0.8 * sess.box + 0.2 * box
            x, y, w, h = np.rint(sess.box).astype(int)
            crop = frame[max(0, y):y + h, max(0, x):x + w]
            if not crop.size:
                sess.miss_count += 1
                continue

            small = cv2.resize(crop, (36, 36), interpolation=cv2.INTER_AREA)
            lab = cv2.cvtColor(small, cv2.COLOR_BGR2LAB)
            rgb = cv2.cvtColor(small, cv2.COLOR_BGR2RGB)
            redness = float(np.median(lab[18:27, 9:27, 1])) - 128.0
            rgb_f = rgb.astype(np.float32) / 255.0

            with _MODEL_LOCK:
                val, next_state = win.model(rgb_f, sess.state, dt=dt)
            sess.state = next_state
            sess.samples.append((rgb, redness))
            sess.wave.append(float(val))
            sess.capture_times.append(stamp)
            if previous is not None:
                sess.tracked_seconds += min(stamp - previous, 1.5 / fps)
            if len(sess.samples) > target_frames:
                sess.samples = sess.samples[-target_frames:]
                sess.wave = sess.wave[-target_frames:]
                sess.capture_times = sess.capture_times[-target_frames:]
            sess.miss_count = 0
            sess.frames_since_infer += 1
            face_detected = True
            mask_frame = frame
            norm_box = [
                round(max(0.0, float(sess.box[0]) / fw), 4),
                round(max(0.0, float(sess.box[1]) / fh), 4),
                round(min(1.0, float(sess.box[2]) / fw), 4),
                round(min(1.0, float(sess.box[3]) / fh), 4),
            ]
            status_msg = "已锁定正脸，实时采集脉搏信号中"

        n_frames = len(sess.samples)
        face_detected = face_detected and sess.box is not None and sess.miss_count == 0
        live_mask = None
        if face_detected and mask_frame is not None:
            try:
                live_mask = face_segmentation_overlay(mask_frame, sess.box, cv2, np)
            except (ImportError, OSError, RuntimeError, ValueError):
                logging.getLogger(__name__).exception("Face segmentation failed")
        bpm = None
        share = 0.0
        candidate = None
        if len(sess.wave) >= 30:
            wave_arr = np.asarray(sess.wave, dtype=np.float64)
            if np.isfinite(wave_arr).all():
                times = np.asarray(sess.capture_times, dtype=np.float64)
                duration = times[-1] - times[0]
                if duration >= 3.0:
                    grid = np.linspace(times[0], times[-1], len(times))
                    uniform_wave = np.interp(grid, times, wave_arr)
                    bpm, share = pipe["pulse_peak"](uniform_wave, (len(times) - 1) / duration)
                    if face_detected:
                        candidate = _live_pulse_candidate(uniform_wave, times, bpm, share, np)

        live_bpm = sess.update_live_bpm(candidate, sess.capture_times[-1] if face_detected else None)

        if n_frames >= target_frames and sess.tracked_seconds >= _TRACK_SECONDS and (sess.last_result is None or sess.frames_since_infer >= 30):
            faces, redness_list = zip(*sess.samples)
            images = np.asarray(faces, dtype=np.float32) / 255.0
            motion = np.mean(np.abs(np.diff(images, axis=0)), axis=(1, 2, 3))
            signal_vals = [
                float(np.median(redness_list)),
                float(np.percentile(redness_list, 75) - np.percentile(redness_list, 25)),
                float(np.median(motion)),
                float(np.percentile(motion, 90)),
                float(bpm) if bpm is not None and share >= 0.45 else float(np.nan),
                float(share),
            ]
            feats = np.r_[pipe["rgb_features"](list(faces)), signal_vals]
            bundle = pipe["camera_bundle"]
            _, score = pipe["tree_predict"](bundle, feats)
            sess.last_result = _format_prediction(
                score=score,
                threshold=float(bundle["threshold"]),
                bpm=None,
                peak_share=None,
                features=feats,
                model_name=f"Camera {bundle['name']}",
                mode="实时流式 rPPG + RGB + GBDT",
                pulse_quality=None,
            )
            sess.frames_since_infer = 0
            status_msg = "实时分析已出结果，持续监测中"

        pulse_ok = live_bpm is not None
        pulse_share = round(float(share), 4) if math.isfinite(share) else None
        live_bpm = round(live_bpm, 1) if pulse_ok else None
        if face_detected and not pulse_ok and sess.tracked_seconds >= _LIVE_PULSE_MIN_SECONDS:
            status_msg = "心率信号不稳定，请保持正脸稳定并改善光线。"
        result = sess.last_result
        if result is not None:
            result = {
                **result,
                "bpm": live_bpm,
                "pulse_peak_share": pulse_share,
                "pulse_quality": "实时信号稳定" if pulse_ok else "心率信号不稳定",
            }
        return {
            "session_id": session_id,
            "face_detected": face_detected,
            "face_mask_png": live_mask,
            "tracked_seconds": round(sess.tracked_seconds, 1),
            "target_seconds": _TRACK_SECONDS,
            "face_box": norm_box,
            "frames": n_frames,
            "target_frames": target_frames,
            "progress": min(100, int(sess.tracked_seconds / _TRACK_SECONDS * 100)),
            "live_bpm": live_bpm,
            "pulse_stable": pulse_ok,
            "pulse_peak_share": pulse_share,
            "wave_tail": [round(float(v), 4) for v in sess.wave[-60:] if math.isfinite(v)],
            "message": status_msg,
            "result": result,
        }
