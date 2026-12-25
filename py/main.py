import time
from pathlib import Path
import cv2
import numpy as np
import matplotlib.pyplot as plt

IMAGES = [
    Path(r"C:\users\hp\downloads\1131w-sqF-2cVdc1o.jpg"),
    Path(r"C:\users\hp\downloads\20261223_145221.jpg"),
]

OUTPUT_DIR = Path("results_benchmark")
OUTPUT_DIR.mkdir(exist_ok=True)


def load_image_bgr(path: Path) -> np.ndarray:
    img = cv2.imread(str(path))
    if img is None:
        raise FileNotFoundError(f"Impossible de lire : {path}")
    return img


def preprocess_fade_blue_grid(img_bgr: np.ndarray) -> np.ndarray:
    """Canal rouge + renforcement local du contraste pour atténuer les carreaux bleus."""
    red_channel = img_bgr[:, :, 2]
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(red_channel)
    # On repasse en 3 canaux BGR pour être compatible avec tous les moteurs OCR
    return cv2.cvtColor(enhanced, cv2.COLOR_GRAY2BGR)


def load_engines() -> dict:
    """Charge uniquement les moteurs installés (une seule fois en mémoire)."""
    engines = {}

    # 1. RapidOCR
    try:
        from rapidocr_onnxruntime import RapidOCR
        rapid = RapidOCR()

        def run_rapid(img_bgr):
            result, _ = rapid(img_bgr)
            if not result:
                return []
            return [
                (np.array(box, dtype=np.int32), text, float(score))
                for box, text, score in result
            ]

        engines["RapidOCR"] = run_rapid
    except ImportError:
        print("[skip] rapidocr-onnxruntime non installé")

    # 2. Tesseract (nécessite aussi le programme Tesseract + langue 'fra')
    # 2. Tesseract (nécessite le binaire Windows + langue 'fra')
    try:
        import pytesseract
        from pytesseract import Output

        # Décommente et adapte si Tesseract est installé hors du PATH :
        # pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

        # Vérifie dès le chargement que l'exécutable existe vraiment
        pytesseract.get_tesseract_version()

        def run_tesseract(img_bgr):
            img_rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)
            data = pytesseract.image_to_data(img_rgb, lang="fra", output_type=Output.DICT)
            items = []
            for i, raw_text in enumerate(data["text"]):
                text = raw_text.strip()
                conf = float(data["conf"][i])
                if not text or conf < 0:
                    continue
                x, y, w, h = data["left"][i], data["top"][i], data["width"][i], data["height"][i]
                box = np.array([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], dtype=np.int32)
                items.append((box, text, conf / 100.0))
            return items

        engines["Tesseract"] = run_tesseract
    except ImportError:
        print("[skip] pytesseract non installé")
    except Exception as exc:
        print(f"[skip] Tesseract binaire indisponible : {exc}")

    # 3. EasyOCR (PyTorch, CPU)
    try:
        import easyocr
        reader = easyocr.Reader(["fr"], gpu=False)

        def run_easy(img_bgr):
            img_rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)
            result = reader.readtext(img_rgb)
            return [
                (np.array(box, dtype=np.int32), text, float(score))
                for box, text, score in result
            ]

        engines["EasyOCR"] = run_easy
    except ImportError:
        print("[skip] easyocr non installé")

    # 4. PaddleOCR (l'API varie légèrement entre les versions 2.x et 3.x)
    try:
        from paddleocr import PaddleOCR
        paddle = PaddleOCR(lang="fr", use_textline_orientation=True)

        def run_paddle(img_bgr):
            # API classique 2.x ; sur une version 3.x récente, adapter vers .predict()
            raw = paddle.ocr(img_bgr, cls=True)
            if not raw or not raw[0]:
                return []
            return [
                (np.array(line[0], dtype=np.int32), line[1][0], float(line[1][1]))
                for line in raw[0]
            ]

        engines["PaddleOCR"] = run_paddle
    except ImportError:
        print("[skip] paddleocr non installé")
    except Exception as exc:
        print(f"[skip] paddleocr installé mais erreur d'init : {exc}")

    return engines


def draw_boxes(img_bgr: np.ndarray, items: list) -> np.ndarray:
    canvas = img_bgr.copy()
    for box, _, score in items:
        color = (0, 200, 0) if score >= 0.85 else (0, 140, 255)  # BGR : vert ou orange
        cv2.polylines(canvas, [box], isClosed=True, color=color, thickness=3)
    return cv2.cvtColor(canvas, cv2.COLOR_BGR2RGB)


def run_benchmark():
    engines = load_engines()
    if not engines:
        print("Aucun moteur OCR disponible.")
        return

    for img_path in IMAGES:
        img_bgr = load_image_bgr(img_path)
        variants = [("brut", img_bgr)]

        # On teste aussi le filtre anti-quadrillage sur la photo manuscrite
        if "20261223_145221" in img_path.name:
            variants.append(("canal_rouge_clahe", preprocess_fade_blue_grid(img_bgr)))

        for variant_name, variant_img in variants:
            print(f"\n=== {img_path.name} [{variant_name}] ===")
            n_engines = len(engines)
            fig, axes = plt.subplots(1, n_engines, figsize=(6 * n_engines, 8))
            if n_engines == 1:
                axes = [axes]

            for ax, (name, fn) in zip(axes, engines.items()):
                start = time.perf_counter()
                try:
                    items = fn(variant_img)
                except Exception as exc:
                    print(f"\n-- {name} : ERREUR ({exc}) --")
                    ax.set_title(f"{name}\nERREUR")
                    ax.axis("off")
                    continue
                elapsed = time.perf_counter() - start

                avg_conf = (
                    sum(s for _, _, s in items) / len(items) * 100
                    if items
                    else 0.0
                )
                print(
                    f"\n-- {name} : {len(items)} blocs | "
                    f"confiance moy. {avg_conf:.1f}% | {elapsed:.2f} s --"
                )
                for _, text, score in items[:15]:
                    print(f"  ({score * 100:5.1f}%) {text}")
                if len(items) > 15:
                    print(f"  ... (+{len(items) - 15} autres blocs)")

                ax.imshow(draw_boxes(variant_img, items))
                ax.set_title(f"{name}\n{len(items)} blocs | {avg_conf:.1f}% | {elapsed:.2f}s")
                ax.axis("off")

            plt.tight_layout()
            out_file = OUTPUT_DIR / f"{img_path.stem}_{variant_name}.png"
            fig.savefig(out_file, dpi=140)
            print(f"\nAperçu sauvegardé : {out_file}")
            plt.show()


if __name__ == "__main__":
    run_benchmark()