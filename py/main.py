from rapidocr_onnxruntime import RapidOCR

# Initialisation du moteur (se charge une seule fois)
engine = RapidOCR()

def test_image(image_path):
    print(f"\n--- Résultat pour : {image_path} ---")
    result, elapse = engine(image_path)

    if not result:
        print("Aucun texte détecté.")
        return

    for box, text, score in result:
        # box contient les 4 coins [[x1,y1], [x2,y2], [x3,y3], [x4,y4]]
        x, y = int(box[0][0]), int(box[0][1])
        print(f"[y={y:4d}, x={x:4d}] ({score*100:5.1f}%) : {text}")

    print(f"Temps total : {sum(elapse):.2f} s")

# Test sur votre facture numérique et votre facture manuscrite
test_image(r"C:\users\hp\downloads\1131w-sqF-2cVdc1o.jpg")
test_image(r"C:\users\hp\downloads\20261223_145221.jpg")