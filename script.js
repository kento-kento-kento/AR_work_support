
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
const captureButton = document.getElementById("capture-image");
const imageArea = document.getElementById("image-area");

let currentCondition = null;
let cameraStream = null;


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

    // 前回の撮影画像を初期化
    imageArea.textContent = "撮影画像はまだありません";

    // 条件Aでは撮影画像と撮影ボタンを非表示
    if (currentCondition === "A") {
        imageSection.classList.add("hidden");
        captureButton.classList.add("hidden");
    } else {
        imageSection.classList.remove("hidden");
        captureButton.classList.remove("hidden");
    }

    showScreen(experimentScreen);

    // 実験画面のカメラ映像を再生
    try {
        await experimentCamera.play();
    } catch (error) {
        console.error("映像の再生に失敗しました:", error);
    }
});


// 実験画面 → 実験終了画面
endExperimentButton.addEventListener("click", () => {
    showScreen(endScreen);
});


// 実験終了画面 → タイトル画面
returnToTitleButton.addEventListener("click", () => {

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

// カメラ映像を撮影して静止画として表示
captureButton.addEventListener("click", () => {

    if (
        !experimentCamera.videoWidth ||
        !experimentCamera.videoHeight
    ) {
        alert("カメラ映像の準備ができていません。");
        return;
    }

    // 撮影用Canvasを作成
    const canvas = document.createElement("canvas");

    canvas.width = experimentCamera.videoWidth;
    canvas.height = experimentCamera.videoHeight;

    const context = canvas.getContext("2d");

    // 現在のカメラ映像をCanvasに描画
    context.drawImage(
        experimentCamera,
        0,
        0,
        canvas.width,
        canvas.height
    );

    // Canvasから画像データを取得
    const imageData = canvas.toDataURL("image/jpeg", 0.9);

    // 撮影画像を表示
    const capturedImage = document.createElement("img");

    capturedImage.src = imageData;
    capturedImage.alt = "撮影画像";
    capturedImage.style.width = "100%";
    capturedImage.style.display = "block";

    imageArea.replaceChildren(capturedImage);
});