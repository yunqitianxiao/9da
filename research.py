"""Adapter to FacePhys (清华微面) rPPG, RGB features, and DIF GBDT/Fusion classifiers."""
from functools import lru_cache
import json
import math
import os
from pathlib import Path
import sys

ROOT = Path(os.environ.get("JIUDA_FACEPHYS_ROOT", Path(__file__).resolve().parent.parent / "facephys-local"))
UPSTREAM_ROOT = Path(os.environ.get("JIUDA_FACEPHYS_UPSTREAM", ROOT.parent / "FacePhys-Release"))
DATASET_ROOT = Path(os.environ.get("JIUDA_DRUNK_DATASET", Path.home() / "下载" / "drunk_dataset"))
TREES_DIR = ROOT / "dif-trees-v2"
PULSE_ENABLED = os.environ.get("JIUDA_FACEPHYS_AUTHORIZED", "1") != "0"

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
    from analyze import cv2, np
    from dif_tree_models import predict as tree_predict
    from dif_trees import rgb_features
    from intoxication import FaceWindow, PULSE, VISUAL, video_windows
    import joblib

    camera_bundle = joblib.load(TREES_DIR / "camera-gbdt.joblib")
    fusion_path = TREES_DIR / "fusion-gbdt.joblib"
    fusion_bundle = joblib.load(fusion_path) if fusion_path.is_file() else None
    return {
        "cv2": cv2,
        "np": np,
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
    drunk_like = bool(score >= threshold)
    return {
        "label": "画面更像醉酒样本" if drunk_like else "画面更像清醒样本",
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
    threshold = float(bundle["threshold"])
    drunk_like = bool(score >= threshold)
    return {
        "source_id": source_id,
        "partition": entry["partition"],
        "true_label": "醉酒样本 (drunk)" if entry["label"] == 1 else "清醒样本 (sober)",
        "label": "画面更像醉酒样本" if drunk_like else "画面更像清醒样本",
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
        mode="清华微面 FacePhys rPPG + RGB + GBDT",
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
        "rppg_backbone": "清华微面 FacePhys (ONNX)",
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
