from flask import Flask, render_template, request, jsonify
import json, os

app = Flask(__name__)

# JSON file to persist DFA data
DATA_FILE = "dfas.json"

# Load existing DFAs from file if available
if os.path.exists(DATA_FILE):
    with open(DATA_FILE, "r") as f:
        dfa_store = json.load(f)
else:
    dfa_store = {}

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/api/save_dfa', methods=['POST'])
def save_dfa():
    data = request.get_json()
    name = data.get('name')
    dfa = data.get('dfa')
    if not name or not dfa:
        return jsonify({'error': 'Missing name or DFA definition'}), 400

    # Save in memory
    dfa_store[name] = dfa

    # Save to JSON file
    with open(DATA_FILE, "w") as f:
        json.dump(dfa_store, f, indent=2)

    return jsonify({'message': f'DFA "{name}" saved successfully'})

@app.route('/api/list_dfas', methods=['GET'])
def list_dfas():
    return jsonify(list(dfa_store.keys()))

@app.route('/api/get_dfa/<name>', methods=['GET'])
def get_dfa(name):
    if name in dfa_store:
        return jsonify(dfa_store[name])
    return jsonify({'error': 'DFA not found'}), 404

@app.route('/api/simulate', methods=['POST'])
def simulate():
    data = request.get_json()
    dfa = data.get('dfa')
    input_str = data.get('input', '')

    states = dfa['states']
    alphabet = dfa['alphabet']
    start = dfa['start']
    accept = dfa['accept']
    transitions = dfa['transitions']

    current = start
    path = [current]
    for ch in input_str:
        if ch not in alphabet:
            return jsonify({'error': f'Invalid symbol "{ch}"'}), 400
        current = transitions[current][ch]
        path.append(current)

    result = 'ACCEPTED' if current in accept else 'REJECTED'
    return jsonify({'result': result, 'final_state': current, 'path': path})

if __name__ == '__main__':
    app.run(debug=True)
