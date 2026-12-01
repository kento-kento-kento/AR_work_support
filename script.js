
// 各画面の取得
const titleScreen = document.getElementById("title-screen");
const conditionScreen = document.getElementById("condition-screen");
const preparationScreen = document.getElementById("preparation-screen");
const experimentScreen = document.getElementById("experiment-screen");
const endScreen = document.getElementById("end-screen");

// ボタン・表示要素の取得
const goToConditionButton = document.getElementById("go-to-condition");
const backToTitleButton = document.getElementById("back-to-title");
const conditionButtons = document.querySelectorAll(".condition-button");

const startCameraButton = document.getElementById("start-camera");
const backToConditionButton = document.getElementById("back-to-condition");
const startExperimentButton = document.getElementById("start-experiment");
const endExperimentButton = document.getElementById("end-experiment");
const returnToTitleButton = document.getElementById("return-to-title");

const selectedConditionText = document.getElementById("selected-condition");
const experimentConditionText = document.getElementById("experiment-condition");

// カメラ関連
const camera = document.getElementById("camera");
const experimentCamera = document.getElementById("experiment-camera");
const imageSection = document.getElementById("image-section");
const imageArea = document.getElementById("image-area");
const targetArrow = document.getElementById("target-arrow");
const resumeRecognitionButton = document.getElementById("resume-recognition");

let currentCondition = null;
let cameraStream = null;
let captureTimer = null;
let selectedTarget = null;


// Pythonサーバーに画像を送信
async function sendImageToPython(blob) {
    const formData = new FormData();

    formData.append("file", blob, "capture.jpg");

    try {
        const response = await fetch(
            "https://contribution-york-justify-soldier.trycloudflare.com/upload",
            {
                method: "POST",
                body: formData
            }
        );

        const result = await response.json();

        console.log("Pythonサーバーの応答:", result);

        return result;

    } catch (error) {
        console.error("Pythonサーバーへの送信に失敗:", error);
        return null;
    }
}


// 画面を切り替える関数
function showScreen(screen) {
    document.querySelectorAll(".screen").forEach((element) => {
        element.classList.add("hidden");
    });

    screen.classList.remove("hidden");
}


// タイトル画面 → 条件選択画面
goToConditionButton.addEventListener("click", () => {
    showScreen(conditionScreen);
});


// 条件選択画面 → 実験準備画面
conditionButtons.forEach((button) => {
    button.addEventListener("click", () => {
        currentCondition = button.dataset.condition;

        const conditionNames = {
            A: "条件A：直接重畳表示",
            B: "条件B：撮影画像上での強調表示",
            C: "条件C：撮影画像上での強調表示と矢印"
        };

        selectedConditionText.textContent =
            "選択した条件：" + conditionNames[currentCondition];

        showScreen(preparationScreen);
    });
});

// 実験準備画面 → 条件選択画面
backToConditionButton.addEventListener("click", () => {
    showScreen(conditionScreen);
});


// 条件選択画面 → タイトル画面
backToTitleButton.addEventListener("click", () => {
    showScreen(titleScreen);
});


// カメラを起動
startCameraButton.addEventListener("click", async () => {
    try {
        if (!cameraStream) {
            cameraStream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: "environment"
                },
                audio: false
            });
        }

        // 準備画面と実験画面の両方に同じ映像を設定
        camera.srcObject = cameraStream;
        experimentCamera.srcObject = cameraStream;

        await camera.play();

        startExperimentButton.disabled = false;
        startCameraButton.disabled = true;

    } catch (error) {
        console.error("カメラの起動に失敗しました:", error);
        alert("カメラを起動できませんでした。");
    }
});


// 実験準備画面 → 実験画面
startExperimentButton.addEventListener("click", async () => {
    if (!cameraStream || !currentCondition) {
        return;
    }

    experimentConditionText.textContent =
        "実施条件：" + currentCondition;


        selectedTarget = null;
    // 前回の撮影画像を初期化
    imageArea.textContent = "画像を取得しています";

    // 条件Aでは撮影画像を非表示
    if (currentCondition === "A") {
        imageSection.classList.add("hidden");
    } else {
        imageSection.classList.remove("hidden");
    }

    showScreen(experimentScreen);

    // 実験画面のカメラ映像を再生
    try {
        await experimentCamera.play();
    } catch (error) {
        console.error("映像の再生に失敗しました:", error);
    }

    // 条件B・Cでは画像を自動取得
    if (currentCondition === "B" || currentCondition === "C") {
        captureImage();

        captureTimer = setInterval(() => {
            captureImage();
        }, 1500); //1500=1.5秒
    }
});



// 実験画面 → 実験終了画面
endExperimentButton.addEventListener("click", () => {

    // 自動画像取得を停止
    if (captureTimer !== null) {
        clearInterval(captureTimer);
        captureTimer = null;
    }

    showScreen(endScreen);
});


// 実験終了画面 → タイトル画面
returnToTitleButton.addEventListener("click", () => {

    // 自動画像取得を停止
    if (captureTimer !== null) {
        clearInterval(captureTimer);
        captureTimer = null;
    }

    // カメラを停止
    if (cameraStream) {
        cameraStream.getTracks().forEach((track) => {
            track.stop();
        });
    }

    cameraStream = null;
    camera.srcObject = null;
    experimentCamera.srcObject = null;

    // 選択状態を初期化
    currentCondition = null;
    startCameraButton.disabled = false;
    startExperimentButton.disabled = true;

    showScreen(titleScreen);
});



// カメラ映像を自動取得して静止画として表示

async function captureImage() {

    if (
        !experimentCamera.videoWidth ||
        !experimentCamera.videoHeight
    ) {
        return;
    }

    // 撮影用Canvasを作成
    const canvas = document.createElement("canvas");

    canvas.width = experimentCamera.videoWidth;
    canvas.height = experimentCamera.videoHeight;

    const context = canvas.getContext("2d");

    context.drawImage(
        experimentCamera,
        0,
        0,
        canvas.width,
        canvas.height
    );

    // 撮影画像をPythonサーバーに送信し、検出結果を受け取る
    const blob = await new Promise((resolve) => {
        canvas.toBlob(resolve, "image/jpeg", 0.9);
    });

    const detectionResult = blob
        ? await sendImageToPython(blob)
        : null;

    const imageData = canvas.toDataURL("image/jpeg", 0.9);

    // 画像と枠を重ねる領域
    const wrapper = document.createElement("div");
    wrapper.style.position = "relative";
    wrapper.style.width = "100%";
    wrapper.style.height = "100%";

    // 取得画像
    const capturedImage = document.createElement("img");

    capturedImage.alt = "自動取得画像";
    capturedImage.style.width = "100%";
    capturedImage.style.height = "100%";
    capturedImage.style.objectFit = "cover";
    capturedImage.style.display = "block";

    // Pythonによる自動検出枠を表示する領域
    const detectionLayer = document.createElement("div");

    detectionLayer.style.position = "absolute";
    detectionLayer.style.left = "0";
    detectionLayer.style.top = "0";
    detectionLayer.style.width = "100%";
    detectionLayer.style.height = "100%";
    detectionLayer.style.pointerEvents = "none";


    wrapper.append(
        capturedImage,
        detectionLayer
    );
    imageArea.replaceChildren(wrapper);

    // 仮の強調位置
    const target = {
        x: 0.35,
        y: 0.30,
        width: 0.25,
        height: 0.30
    };

    // 画像の読み込み完了後に枠の位置を設定
    capturedImage.onload = () => {

        const scale = Math.max(
            wrapper.clientWidth / capturedImage.naturalWidth,
            wrapper.clientHeight / capturedImage.naturalHeight
        );

        const displayedWidth =
            capturedImage.naturalWidth * scale;

        const displayedHeight =
            capturedImage.naturalHeight * scale;

        const offsetX =
            (wrapper.clientWidth - displayedWidth) / 2;

        const offsetY =
            (wrapper.clientHeight - displayedHeight) / 2;

        // Pythonの検出結果を枠として表示
        detectionLayer.replaceChildren();

        if (
            detectionResult &&
            Array.isArray(detectionResult.boxes)
        ) {
            detectionResult.boxes.forEach((box) => {

                const detectionBox = document.createElement("div");

                detectionBox.style.position = "absolute";
                detectionBox.style.boxSizing = "border-box";
                detectionBox.style.border = "3px solid lime";
                detectionBox.style.backgroundColor =
                    "rgba(0, 255, 0, 0.10)";

                detectionBox.style.cursor = "pointer";
                detectionBox.style.pointerEvents = "auto";

                // 緑色の枠をタップしたときの処理
                detectionBox.addEventListener("click", () => {

                    // 既に選択中なら何もしない
                    if (selectedTarget) {
                        return;
                    }

                    // 選択した枠の位置を保存
                    selectedTarget = {
                        x: box.x / capturedImage.naturalWidth,
                        y: box.y / capturedImage.naturalHeight,
                        width: box.width / capturedImage.naturalWidth,
                        height: box.height / capturedImage.naturalHeight
                    };

                    // 画像の自動更新を停止
                    clearInterval(captureTimer);

                    resumeRecognitionButton.classList.remove("hidden");

                    // 選択状態を枠の色に反映
                    detectionLayer.querySelectorAll("div").forEach((element) => {
                        element.style.borderColor = "lime";
                        element.style.backgroundColor = "rgba(0, 255, 0, 0.10)";
                    });

                    detectionBox.style.borderColor = "blue";
                    detectionBox.style.backgroundColor = "rgba(0, 0, 255, 0.20)";

                    updateTargetArrow();
                });

                // Pythonから返された座標を表示座標に変換
                detectionBox.style.left =
                    `${offsetX + (box.x / capturedImage.naturalWidth) * displayedWidth}px`;

                detectionBox.style.top =
                    `${offsetY + (box.y / capturedImage.naturalHeight) * displayedHeight}px`;

                detectionBox.style.width =
                    `${(box.width / capturedImage.naturalWidth) * displayedWidth}px`;

                detectionBox.style.height =
                    `${(box.height / capturedImage.naturalHeight) * displayedHeight}px`;

                detectionLayer.appendChild(detectionBox);
            });
        }

        updateTargetArrow();
    };

    capturedImage.src = imageData;
}

// 上部のカメラ映像に矢印を表示
function updateTargetArrow() {

    // 条件Cかつ枠が選択されている場合のみ表示
    if (currentCondition !== "C" || !selectedTarget) {
        targetArrow.classList.add("hidden");
        return;
    }

    const videoWidth = experimentCamera.videoWidth;
    const videoHeight = experimentCamera.videoHeight;

    const displayWidth = experimentCamera.clientWidth;
    const displayHeight = experimentCamera.clientHeight;

    if (!videoWidth || !videoHeight ||
        !displayWidth || !displayHeight) {
        return;
    }

    // object-fit: contain に合わせて表示サイズを計算
    const scale = Math.max(displayWidth / videoWidth, displayHeight / videoHeight);

    const actualWidth = videoWidth * scale;
    const actualHeight = videoHeight * scale;

    const offsetX = (displayWidth - actualWidth) / 2;
    const offsetY = (displayHeight - actualHeight) / 2;

    // 枠の中央位置を計算
    const x = offsetX +
        (selectedTarget.x + selectedTarget.width / 2) * actualWidth;

    const y = offsetY +
        (selectedTarget.y + selectedTarget.height / 2) * actualHeight;

    targetArrow.style.left = `${x}px`;
    targetArrow.style.top = `${y}px`;

    targetArrow.classList.remove("hidden");
}

// 認識再開ボタン
resumeRecognitionButton.addEventListener("click", () => {

    // 選択状態を解除
    selectedTarget = null;

    // 矢印を消す
    updateTargetArrow();

    // 再開ボタンを非表示
    resumeRecognitionButton.classList.add("hidden");

    // 画像をすぐに再取得
    captureImage();

    // 1.5秒間隔で自動取得を再開
    captureTimer = setInterval(() => {
        captureImage();
    }, 1500);
});