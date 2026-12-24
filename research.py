"""Adapter to rPPG, RGB features, and DIF GBDT/Fusion classifiers."""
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
        bpm=bpm if pulse_ok else None,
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
_TRACK_SECONDS = 12
_MIN_TRACK_FPS = 8
_MIN_TRACK_FRAMES = _TRACK_SECONDS * _MIN_TRACK_FPS
_PULSE_RETRY_SECONDS = 8


def _consistent_pulse(wave, fps, pulse_peak, np):
    """Require support for the full-window peak and reject reliable disagreement."""
    from scipy import signal

    subwindow = round(8 * fps)
    if fps < 8 or len(wave) / fps < 10 or not 0 < subwindow < len(wave):
        return None, "有效采样帧不足，请保持镜头稳定后重测"
    estimates = []
    for index, samples in enumerate((wave, wave[:subwindow], wave[-subwindow:])):
        bpm, share = pulse_peak(samples, fps)
        if bpm is None or not math.isfinite(bpm) or share < 0.35:
            if index == 0:
                return None, "整段脉搏峰偏弱，请在均匀光线下重测"
            estimates.append(None)
            continue
        freq, power = signal.periodogram(signal.detrend(samples), fs=fps, window="hann", nfft=len(samples) * 8)
        band = (freq >= 0.75) & (freq <= 3.0)
        alternative = power[band & (np.abs(freq - bpm / 60) >= 0.25)]
        if alternative.size and alternative.max() >= 0.65 * power[band].max():
            if index == 0:
                return None, "检测到多个接近的频率，请放松面部并保持头部稳定"
            estimates.append(None)
            continue
        estimates.append((bpm, share))
    reliable = [estimate for estimate in estimates if estimate is not None]
    bpm_values = [bpm for bpm, _ in reliable]
    if len(reliable) < 2 or max(bpm_values) - min(bpm_values) > 7.0:
        return None, "前后片段的心率未能相互确认，请保持头部稳定后重测"
    if len(reliable) == 2 and max(share for _, share in reliable) < 0.45:
        return None, "支持同一心率的有效片段不足，可改善光线后重测"
    return float(np.median(bpm_values)), "心率信号稳定"


def _face_color_waves(images, np):
    regions = (images[:, 5:13, 11:25], images[:, 18:25, 7:15], images[:, 18:25, 21:29])
    for index, region in enumerate(regions):
        colors = region.mean(axis=(1, 2), dtype=np.float64)
        baseline = colors.mean(axis=0)
        if np.any(baseline <= 1e-5):
            continue
        red, green, blue = (colors / baseline).T
        wave = green - 0.5 * (red + blue)
        if np.isfinite(wave).all() and np.ptp(wave) > 1e-6:
            yield index, wave


def _face_color_pulse(images, times, pulse_peak, np):
    """Estimate a fallback pulse from measured RGB changes in facial regions."""
    if len(times) < 2:
        return None, 0.0
    duration = times[-1] - times[0]
    if duration < 3 or (len(times) - 1) / duration < 7:
        return None, 0.0
    fps = (len(times) - 1) / duration
    grid = np.linspace(times[0], times[-1], len(times))
    best = (None, 0.0)
    for _, wave in _face_color_waves(images, np):
        bpm, share = pulse_peak(np.interp(grid, times, wave), fps)
        if bpm is not None and math.isfinite(bpm) and share > best[1]:
            best = bpm, share
    return best


def _fragmented_face_pulse(images, times, runs, np):
    """Combine the spectra of separate recordings without joining their waveforms."""
    from scipy import signal

    band = np.arange(0.75, 3.001, 0.025)
    regions = [[], [], []]
    for run in runs:
        if len(run) < 15:
            continue
        stamps = times[run]
        duration = stamps[-1] - stamps[0]
        if duration < 1.8 or (len(run) - 1) / duration < 7:
            continue
        fps = (len(run) - 1) / duration
        grid = np.linspace(stamps[0], stamps[-1], len(run))
        for index, wave in _face_color_waves(images[run], np):
            uniform = np.interp(grid, stamps, wave)
            freq, power = signal.periodogram(signal.detrend(uniform), fs=fps, window="hann", nfft=max(256, len(run) * 8))
            spectrum = np.interp(band, freq, power)
            total = spectrum.sum()
            if total > 1e-14:
                regions[index].append((duration, spectrum / total))

    best = (None, 0.0)
    for windows in regions:
        if len(windows) < 2 or sum(duration for duration, _ in windows) < 4:
            continue
        spectrum = sum(duration * peak for duration, peak in windows)
        index = int(np.argmax(spectrum))
        # Short windows have broad peaks. Require support in at least two recordings.
        matches = sum(abs(band[int(np.argmax(peak))] - band[index]) <= 0.15 for _, peak in windows)
        near = np.abs(band - band[index]) <= 0.12
        share = float(spectrum[near].sum() / spectrum.sum())
        if matches >= 2 and share > max(best[1], 0.20):
            best = float(60 * band[index]), share
    return best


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
        self.segments = []
        self.segment = 0
        self.state = self.initial_state
        self.box = None
        self.miss_count = 0
        self.frames_since_infer = 0
        self.last_result = None
        self.pulse_retry_until = None
        self.best_pulse = (None, 0.0)
        self.bpm_history = []
        self.smoothed_bpm = None
        self.tracked_seconds = 0.0
        self.shift_count = 0

    def pause_tracking(self):
        if self.box is not None:
            self.segment += 1
        self.state = self.initial_state
        self.box = None
        self.miss_count = 0
        self.shift_count = 0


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
        "target_frames": _MIN_TRACK_FRAMES,
        "min_bpm_frames": 45,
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
    window_frames = int(pipe["FRAMES"])
    with sess.lock:
        sess.last_active = time.monotonic()
        face_detected = False
        norm_box = None
        status_msg = "请正对镜头保持稳定"

        for index, raw in enumerate(frame_bytes_list):
            stamp = capture_times[index] if index < len(capture_times) else None
            previous = sess.capture_times[-1] if sess.capture_times else None
            if stamp is None:
                stamp = previous + 1 / fps if previous is not None else 0.0
            elif previous is not None and stamp <= previous:
                continue
            if previous is not None and stamp - previous > 0.6:
                sess.pause_tracking()
            if sess.box is None:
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
                if sess.miss_count >= 5:
                    sess.pause_tracking()
                status_msg = "采集已暂停，请重新正对镜头" if len(boxes) == 0 else "采集已暂停，请保持单人入镜"
                continue

            box = boxes[0]
            if sess.box is not None:
                shift = float(np.linalg.norm((box[:2] + box[2:] / 2) - (sess.box[:2] + sess.box[2:] / 2)))
                if shift > 0.8 * float(sess.box[2]):
                    sess.shift_count += 1
                    if sess.shift_count < max(3, fps // 3):
                        status_msg = "正在重新锁定人脸，已保留采集进度"
                        continue
                    sess.pause_tracking()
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
            sess.segments.append(sess.segment)
            if previous is not None:
                sess.tracked_seconds += min(stamp - previous, 1.5 / _MIN_TRACK_FPS)
            if len(sess.samples) > window_frames:
                sess.samples = sess.samples[-window_frames:]
                sess.wave = sess.wave[-window_frames:]
                sess.capture_times = sess.capture_times[-window_frames:]
                sess.segments = sess.segments[-window_frames:]
            sess.miss_count = 0
            sess.frames_since_infer += 1
            face_detected = True
            norm_box = [
                round(max(0.0, float(sess.box[0]) / fw), 4),
                round(max(0.0, float(sess.box[1]) / fh), 4),
                round(min(1.0, float(sess.box[2]) / fw), 4),
                round(min(1.0, float(sess.box[3]) / fh), 4),
            ]
            status_msg = "已锁定正脸，实时采集脉搏信号中"

        n_frames = len(sess.samples)
        face_detected = face_detected and sess.box is not None and sess.miss_count == 0
        bpm = None
        share = 0.0
        uniform_wave = None
        runs = np.split(np.arange(n_frames), np.flatnonzero(np.diff(sess.segments)) + 1)
        pulse_run = max(runs, key=len)
        times = np.asarray(sess.capture_times, dtype=np.float64)[pulse_run]
        if len(pulse_run) >= 30:
            wave_arr = np.asarray(sess.wave, dtype=np.float64)[pulse_run]
            if np.isfinite(wave_arr).all():
                duration = times[-1] - times[0]
                if duration >= 3.0:
                    grid = np.linspace(times[0], times[-1], len(times))
                    uniform_wave = np.interp(grid, times, wave_arr)
                    sample_fps = (len(times) - 1) / duration
                    bpm, share = pipe["pulse_peak"](uniform_wave, sample_fps)
                    if bpm is not None and math.isfinite(bpm) and share >= 0.30:
                        if sess.bpm_history:
                            ref_bpm = float(np.median([b for b, _ in sess.bpm_history]))
                            # Reject sudden 0.5x/2x harmonic spikes unless strongly supported
                            if abs(bpm - ref_bpm) > 25.0 and share < 0.60:
                                bpm = None
                        if bpm is not None:
                            sess.bpm_history.append((float(bpm), float(share)))
                            sess.bpm_history = sess.bpm_history[-12:]
                            med_bpm = float(np.median([b for b, _ in sess.bpm_history]))
                            if sess.smoothed_bpm is None:
                                sess.smoothed_bpm = med_bpm
                            else:
                                delta = max(-3.0, min(3.0, med_bpm - sess.smoothed_bpm))
                                sess.smoothed_bpm = round(sess.smoothed_bpm + 0.5 * delta, 1)
                            if share > sess.best_pulse[1]:
                                sess.best_pulse = (sess.smoothed_bpm, share)

        enough_samples = n_frames >= _MIN_TRACK_FRAMES and sess.tracked_seconds >= _TRACK_SECONDS
        if enough_samples and (sess.last_result is None or sess.frames_since_infer >= 30):
            faces, redness_list = zip(*sess.samples)
            images = np.asarray(faces, dtype=np.float32) / 255.0
            motion = np.mean(np.abs(np.diff(images, axis=0)), axis=(1, 2, 3))
            continuous = np.diff(sess.segments) == 0
            motion = motion[continuous] if np.any(continuous) else np.zeros(1)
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
            final_bpm = None
            pulse_quality = "未采集到可分析的脉搏信号，请重测"
            if uniform_wave is not None:
                gaps = np.diff(times)
                if gaps.max() <= 0.7 and np.maximum(gaps - 0.2, 0).sum() <= 0.7:
                    final_bpm, pulse_quality = _consistent_pulse(uniform_wave, sample_fps, pipe["pulse_peak"], np)
                else:
                    pulse_quality = "摄像头采样出现中断，请保持页面在前台后重测"
            final_share = share
            if final_bpm is None and len(sess.bpm_history) >= 3:
                hist_vals = [b for b, _ in sess.bpm_history]
                med = float(np.median(hist_vals))
                inliers = [b for b in hist_vals if abs(b - med) <= 10.0]
                if len(inliers) >= 2:
                    final_bpm = float(np.median(inliers))
                    final_share = float(np.median([s for b, s in sess.bpm_history if abs(b - med) <= 10.0]))
                    pulse_quality = "低置信度估算：多窗口平滑心率"
            if final_bpm is None:
                final_bpm, final_share = sess.best_pulse
                if final_bpm is not None:
                    pulse_quality = "低置信度估算：使用本次扫描中最清晰的连续片段"
            if final_bpm is None:
                all_times = np.asarray(sess.capture_times, dtype=np.float64)
                for run in runs:
                    candidate, candidate_share = _face_color_pulse(
                        images[run], all_times[run], pipe["pulse_peak"], np,
                    )
                    if candidate is not None and candidate_share > final_share:
                        final_bpm, final_share = candidate, candidate_share
                if final_bpm is not None:
                    pulse_quality = "低置信度估算：使用面部颜色变化计算"
                else:
                    final_bpm, final_share = _fragmented_face_pulse(images, all_times, runs, np)
                    if final_bpm is not None:
                        pulse_quality = "低置信度估算：多个短采样片段支持同一心率"
            if final_bpm is not None and sess.last_result and sess.last_result.get("bpm") is not None:
                prev_bpm = float(sess.last_result["bpm"])
                if abs(final_bpm - prev_bpm) <= 15.0:
                    final_bpm = 0.65 * prev_bpm + 0.35 * final_bpm
            sess.last_result = _format_prediction(
                score=score,
                threshold=float(bundle["threshold"]),
                bpm=final_bpm,
                peak_share=final_share,
                features=feats,
                model_name=f"Camera {bundle['name']}",
                mode="实时流式 rPPG + RGB + GBDT",
                pulse_quality=pulse_quality,
            )
            sess.frames_since_infer = 0
            status_msg = "检测完成"
            if final_bpm is None and sess.pulse_retry_until is None:
                sess.pulse_retry_until = time.monotonic() + _PULSE_RETRY_SECONDS

        bpm_valid = bpm is not None and math.isfinite(bpm)
        pulse_ok = face_detected and bpm_valid and share >= 0.45
        result = sess.last_result
        progress = int(100 * min(1, sess.tracked_seconds / _TRACK_SECONDS, n_frames / _MIN_TRACK_FRAMES))
        if result is not None and result["bpm"] is None and time.monotonic() < sess.pulse_retry_until:
            result = None
            progress = min(99, progress)
            status_msg = "正在补采心率，请保持正对镜头"
        return {
            "session_id": session_id,
            "face_detected": face_detected,
            "face_mask_png": None,
            "tracked_seconds": round(sess.tracked_seconds, 1),
            "target_seconds": _TRACK_SECONDS,
            "face_box": norm_box,
            "frames": n_frames,
            "target_frames": _MIN_TRACK_FRAMES,
            "progress": progress,
            "live_bpm": round(sess.smoothed_bpm, 1) if (face_detected and sess.smoothed_bpm is not None and len(sess.bpm_history) >= 2) else None,
            "pulse_stable": pulse_ok,
            "pulse_peak_share": round(float(share), 4) if share is not None and math.isfinite(share) else None,
            "wave_tail": [],
            "message": status_msg,
            "result": result,
        }
