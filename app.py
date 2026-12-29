from flask import Flask, request, jsonify, send_from_directory
import pickle

app = Flask(__name__)

with open("model.pkl", "rb") as f:
    model = pickle.load(f)

def flatten(data):
    result = []
    for item in data:
        if isinstance(item, list):
            result.extend(flatten(item))
        else:
            result.append(item)
    return result

@app.route("/")
def home():
    return send_from_directory(".", "index.html")

@app.route("/<path:filename>")
def files(filename):
    return send_from_directory(".", filename)

@app.route("/predict", methods=["POST"])
def predict():
    data = request.get_json()
    numbers = flatten(data["data"])
    print("Numbers received:", len(numbers))

    prediction = model.predict([numbers])[0]
    confidence = max(model.predict_proba([numbers])[0])

    print("Prediction:", prediction, confidence)
    return jsonify({
        "prediction": prediction,
        "confidence": round(float(confidence) * 100, 1)
    })

if __name__ == "__main__":
    app.run(port=5000, debug=True)