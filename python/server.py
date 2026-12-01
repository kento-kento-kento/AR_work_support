
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import cv2
import numpy as np

app = FastAPI()

# Webアプリからのアクセスを許可
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        "https://kento-kento-kento.github.io",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {"message": "AR Work Support Python Server is running!"}


@app.post("/upload")

@app.post("/upload")
async def upload_image(file: UploadFile = File(...)):
    # 画像を読み込む
    contents = await file.read()
    image_array = np.frombuffer(contents, np.uint8)
    image = cv2.imdecode(image_array, cv2.IMREAD_COLOR)

    if image is None:
        return {"error": "画像を読み込めませんでした"}

    height, width = image.shape[:2]

    # グレースケール変換
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

    # ノイズ軽減
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)

    # エッジ検出
    edges = cv2.Canny(blurred, 50, 150)

    # 輪郭検出
    contours, _ = cv2.findContours(
        edges,
        cv2.RETR_EXTERNAL,
        cv2.CHAIN_APPROX_SIMPLE
    )

    # 検出した矩形を格納
    boxes = []

    for contour in contours:
        area = cv2.contourArea(contour)

        # 認識する面積の範囲を設定
        if area < 450 or area > 4000:
            continue

        x, y, w, h = cv2.boundingRect(contour)

        boxes.append({
            "x": int(x),
            "y": int(y),
            "width": int(w),
            "height": int(h)
        })

    return {
        "message": "画像を正常に受信しました",
        "image_width": width,
        "image_height": height,
        "detected_count": len(boxes),
        "boxes": boxes
    }
