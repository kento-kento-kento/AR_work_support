
const camera = document.getElementById("camera");
const startButton = document.getElementById("start-camera");

startButton.addEventListener("click", async () => {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: "environment"
            },
            audio: false
        });

        camera.srcObject = stream;

    } catch (error) {
        console.error("カメラの起動に失敗しました:", error);
        alert("カメラを起動できませんでした。");
    }
});
