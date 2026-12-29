const video = document.getElementById("video");
const canvas = document.getElementById("output");
const ctx = canvas.getContext("2d");
const statusText = document.getElementById("status");
const resultText = document.getElementById("result");

canvas.width = 640;
canvas.height = 480;

let sequence = [];
let recording = false;
let currentLabel = "";
let dataset = [];
let camera = null;

function startCamera() {
    statusText.innerText = "Camera starting...";
    if (!camera) {
        camera = new Camera(video, {
            onFrame: async () => {
                await hands.send({image: video});
            },
            width: 640,
            height: 480
        });
    }
    camera.start();
}

function stopCamera() {
    if (camera) camera.stop();
    statusText.innerText = "Camera stopped";
}

document.getElementById("recordBtn").onclick = function() {
    currentLabel = document.getElementById("signLabel").value;
    recording = true;
    sequence = [];
    statusText.innerText = "Recording: " + currentLabel;
};

document.getElementById("downloadBtn").onclick = function() {
    const blob = new Blob([JSON.stringify(dataset)], {type: "application/json"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "dataset.json";
    a.click();
};

async function predictSign(data) {
    try {
        const response = await fetch("/predict", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({data: data})
        });
        const answer = await response.json();
        resultText.innerText = answer.prediction + " (" + answer.confidence + "%)";
    } catch (error) {
        resultText.innerText = "Server run avvatledu";
    }
}

function onResults(results) {
    ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const landmarks = results.multiHandLandmarks[0];
        const wrist = landmarks[0];
        let frame = [];

        for (let point of landmarks) {
            frame.push(point.x - wrist.x);
            frame.push(point.y - wrist.y);
            frame.push(point.z - wrist.z);
        }

        sequence.push(frame);
        statusText.innerText = "Frames: " + sequence.length + " / 30";

        if (sequence.length === 30) {
            if (recording) {
                dataset.push({label: currentLabel, data: sequence});
                statusText.innerText = currentLabel + " saved. Total: " + dataset.length;
                recording = false;
            } else {
                predictSign(sequence);
            }
            sequence = [];
        }
    }
}

const hands = new Hands({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7
});

hands.onResults(onResults);