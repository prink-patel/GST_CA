import base64
import gc
import json
import os
import sys
import numpy as np
import cv2
import pymupdf

_ocr_instance = None
_ocr_failed_reason = None


def get_ocr():
    global _ocr_instance, _ocr_failed_reason
    if _ocr_failed_reason is not None:
        return None
    if _ocr_instance is None:
        try:
            from rapidocr_onnxruntime import RapidOCR
            _ocr_instance = RapidOCR(
                intra_op_num_threads=1,
                inter_op_num_threads=1,
                use_angle_cls=False,
            )
        except Exception as exc:
            _ocr_failed_reason = str(exc)
            return None
    return _ocr_instance


def compute_sharpness(img_bgr):
    """Memory-safe sharpness score using downscaled CV_32F Laplacian."""
    h, w = img_bgr.shape[:2]
    scale = min(1.0, 800.0 / max(h, w, 1))
    small = cv2.resize(img_bgr, (max(1, int(w * scale)), max(1, int(h * scale)))) if scale < 1.0 else img_bgr
    gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
    lap = cv2.Laplacian(gray, cv2.CV_32F)
    _, stddev = cv2.meanStdDev(lap)
    return float(stddev[0][0] ** 2)


def downscale_if_huge(img_bgr, max_dim=1800):
    h, w = img_bgr.shape[:2]
    if max(h, w) <= max_dim:
        return img_bgr, 1.0
    scale = max_dim / float(max(h, w))
    resized = cv2.resize(img_bgr, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
    return resized, scale


def deskew_image(img_bgr):
    """Detect and correct small scan tilt (-5 to +5 deg) using horizontal line/text orientation."""
    h, w = img_bgr.shape[:2]
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(gray, 50, 150, apertureSize=3)
    lines = cv2.HoughLinesP(edges, 1, np.pi / 180, threshold=max(80, w // 6), minLineLength=w // 5, maxLineGap=20)
    angles = []
    if lines is not None:
        for line in lines:
            x1, y1, x2, y2 = line[0]
            if abs(x2 - x1) > abs(y2 - y1) * 3:
                ang = np.degrees(np.arctan2(y2 - y1, x2 - x1))
                if abs(ang) <= 5.0:
                    angles.append(ang)
    if not angles:
        return img_bgr, 0.0

    median_angle = float(np.median(angles))
    if abs(median_angle) < 0.15:
        return img_bgr, 0.0

    M = cv2.getRotationMatrix2D((w / 2.0, h / 2.0), median_angle, 1.0)
    rotated = cv2.warpAffine(img_bgr, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    return rotated, round(median_angle, 2)


def detect_vertical_col_dividers(img_bgr):
    """Detect vertical table grid lines via morphological filtering to anchor column boundaries."""
    h, w = img_bgr.shape[:2]
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    bw = cv2.adaptiveThreshold(~gray, 255, cv2.ADAPTIVE_THRESH_MEAN_C, cv2.THRESH_BINARY, 15, -2)
    vert_len = max(20, h // 12)
    vert_kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (1, vert_len))
    vert_mask = cv2.erode(bw, vert_kernel)
    vert_mask = cv2.dilate(vert_mask, vert_kernel)

    col_sum = np.sum(vert_mask > 0, axis=0)
    raw_xs = np.where(col_sum > h * 0.15)[0]
    if len(raw_xs) == 0:
        return []

    # Cluster nearby x pixels into single divider coordinates
    dividers = []
    group = [int(raw_xs[0])]
    for x in raw_xs[1:]:
        if int(x) - group[-1] <= 8:
            group.append(int(x))
        else:
            dividers.append(round(sum(group) / len(group), 1))
            group = [int(x)]
    dividers.append(round(sum(group) / len(group), 1))
    return dividers


def enhance_image_opencv(img_bgr):
    """Denoise, boost contrast via CLAHE, and sharpen for low-confidence scans."""
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    denoised = cv2.fastNlMeansDenoising(gray, None, h=8, templateWindowSize=7, searchWindowSize=15)
    clahe = cv2.createCLAHE(clipLimit=2.2, tileGridSize=(8, 8))
    contrast = clahe.apply(denoised)
    kernel = np.array([[0, -1, 0], [-1, 5, -1], [0, -1, 0]], dtype=np.float32)
    sharpened = cv2.filter2D(contrast, -1, kernel)
    return cv2.cvtColor(sharpened, cv2.COLOR_GRAY2BGR)


def split_span_into_tokens(text, x0, y0, x1, y1, conf):
    """Split multi-token OCR spans proportionally by character width so table cells align cleanly."""
    parts = [p for p in text.split() if p]
    if len(parts) <= 1:
        return [{"text": text.strip(), "confidence": conf, "bbox": {"x0": x0, "y0": y0, "x1": x1, "y1": y1}}]

    # Do not split multi-word headings unless they look like multiple numeric values or known series headers
    all_numeric_like = all(any(ch.isdigit() for ch in p) and len(p) <= 10 for p in parts)
    has_series_words = any(p.lower() in ("main", "2p", "aux-a", "aux-b", "section", "particulars") for p in parts)
    if not (all_numeric_like or has_series_words):
        return [{"text": text.strip(), "confidence": conf, "bbox": {"x0": x0, "y0": y0, "x1": x1, "y1": y1}}]

    total_chars = max(1, len(text))
    span_w = max(1.0, x1 - x0)
    tokens = []
    cursor = 0
    for p in parts:
        idx = text.find(p, cursor)
        if idx < 0:
            idx = cursor
        tx0 = x0 + (idx / total_chars) * span_w
        tx1 = x0 + ((idx + len(p)) / total_chars) * span_w
        tokens.append({
            "text": p,
            "confidence": conf,
            "bbox": {"x0": round(tx0, 1), "y0": y0, "x1": round(tx1, 1), "y1": y1},
        })
        cursor = idx + len(p)
    return tokens


def rapidocr_result_to_words(result):
    words = []
    conf_sum = 0.0
    if not result:
        return words, 0.0

    for item in result:
        points, text, conf = item[0], str(item[1] or "").strip(), float(item[2] or 0.0)
        if not text:
            continue
        xs = [float(p[0]) for p in points]
        ys = [float(p[1]) for p in points]
        x0, y0, x1, y1 = min(xs), min(ys), max(xs), max(ys)
        split_tokens = split_span_into_tokens(text, x0, y0, x1, y1, conf)
        words.extend(split_tokens)
        conf_sum += conf

    avg_conf = (conf_sum / len(result)) if result else 0.0
    return words, avg_conf


def run_ocr_on_png_bytes(png_bytes):
    ocr = get_ocr()
    if ocr is None:
        return None, 0.0, 0.0, []

    arr = np.frombuffer(png_bytes, np.uint8)
    img_bgr = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img_bgr is None:
        return [], 0.0, 0.0, []

    img_bgr, _ = downscale_if_huge(img_bgr, max_dim=1800)
    img_bgr, _ = deskew_image(img_bgr)
    lap_var = compute_sharpness(img_bgr)
    col_dividers = detect_vertical_col_dividers(img_bgr)

    result, _ = ocr(img_bgr)
    words, avg_conf = rapidocr_result_to_words(result)

    # Re-run on OpenCV enhanced image if confidence < 0.88 or too few regions
    if avg_conf < 0.88 or len(words) < 6:
        enhanced = enhance_image_opencv(img_bgr)
        result_enh, _ = ocr(enhanced)
        words_enh, avg_conf_enh = rapidocr_result_to_words(result_enh)
        if len(words_enh) > len(words) or avg_conf_enh > avg_conf:
            words, avg_conf = words_enh, avg_conf_enh

    return words, avg_conf, lap_var, col_dividers


def process_pdf(file_path):
    pages = []
    fallback_images = []
    with pymupdf.open(file_path) as doc:
        for idx, page in enumerate(doc):
            page_num = idx + 1
            digital_words = page.get_text("words") or []
            if len(digital_words) >= 15:
                words = []
                for w in digital_words:
                    x0, y0, x1, y1, txt = float(w[0]), float(w[1]), float(w[2]), float(w[3]), str(w[4]).strip()
                    if txt:
                        words.append({
                            "text": txt,
                            "confidence": 0.99,
                            "bbox": {"x0": x0, "y0": y0, "x1": x1, "y1": y1},
                        })
                pages.append({
                    "page": page_num,
                    "source": "pymupdf_digital",
                    "confidence": 99.0,
                    "col_dividers": [],
                    "text": page.get_text("text") or "",
                    "words": words,
                })
                continue

            rect = page.rect
            max_side = max(rect.width, rect.height, 1.0)
            zoom = min(2.2, 1500.0 / max_side)
            pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom))
            png_bytes = pix.tobytes("png")
            del pix
            words, avg_conf, lap_var, col_dividers = run_ocr_on_png_bytes(png_bytes)
            if words is None:
                fallback_images.append("data:image/png;base64," + base64.b64encode(png_bytes).decode("ascii"))
                del png_bytes
                gc.collect()
                continue
            del png_bytes
            gc.collect()
            if not words:
                continue
            pages.append({
                "page": page_num,
                "source": "rapidocr",
                "confidence": round(avg_conf * 100.0, 2),
                "sharpness": round(lap_var, 2),
                "col_dividers": col_dividers,
                "text": "\n".join(w["text"] for w in words),
                "words": words,
            })
    return pages, fallback_images


def process_image(file_path):
    with open(file_path, "rb") as f:
        img_bytes = f.read()
    words, avg_conf, lap_var, col_dividers = run_ocr_on_png_bytes(img_bytes)
    if words is None:
        return [], ["data:image/png;base64," + base64.b64encode(img_bytes).decode("ascii")]
    return [{
        "page": 1,
        "source": "rapidocr",
        "confidence": round(avg_conf * 100.0, 2),
        "sharpness": round(lap_var, 2),
        "col_dividers": col_dividers,
        "text": "\n".join(w["text"] for w in words),
        "words": words,
    }], []


def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Usage: ocr_auditor.py <file_path> [mime_type]"}))
        sys.exit(1)

    file_path = sys.argv[1]
    mime_type = sys.argv[2] if len(sys.argv) > 2 else ""

    if not os.path.exists(file_path):
        print(json.dumps({"error": f"File not found: {file_path}"}))
        sys.exit(1)

    is_pdf = file_path.lower().endswith(".pdf") or "pdf" in mime_type.lower()
    pages, fallback_images = process_pdf(file_path) if is_pdf else process_image(file_path)

    if fallback_images and not pages:
        print(json.dumps({
            "fallback_tesseract": True,
            "reason": _ocr_failed_reason or "RapidOCR unavailable",
            "page_images": fallback_images,
        }))
        return

    total_words = sum(len(p["words"]) for p in pages)
    avg_conf = (sum(p["confidence"] for p in pages) / len(pages)) if pages else 0.0

    if not pages or total_words < 6 or avg_conf < 50.0:
        print(json.dumps({
            "rejected": True,
            "rejection_reason": (
                f"Please upload a properly written and clear bill/stock image. "
                f"(Detected {total_words} text regions, avg confidence {avg_conf:.1f}%)"
            ),
            "pages": pages,
        }))
        return

    print(json.dumps({
        "rejected": False,
        "avg_confidence": round(avg_conf, 2),
        "pages": pages,
    }))


if __name__ == "__main__":
    main()
