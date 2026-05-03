from flask import Flask, request, jsonify, send_from_directory
import sqlite3
import os
import json

app = Flask(__name__, static_folder='.', static_url_path='')

# Database setup
DB_NAME = 'database.db'

def get_db():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    c = conn.cursor()
    c.execute('''
        CREATE TABLE IF NOT EXISTS complaints (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            desc TEXT NOT NULL,
            category TEXT NOT NULL,
            status TEXT NOT NULL,
            date TEXT NOT NULL,
            userId TEXT NOT NULL,
            anonymous BOOLEAN NOT NULL,
            hasAttachment BOOLEAN NOT NULL,
            feedback_rating INTEGER,
            feedback_text TEXT
        )
    ''')
    conn.commit()
    conn.close()

# Initialize DB on startup
init_db()

# --- Routes for serving frontend ---
@app.route('/')
def serve_index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    if os.path.exists(path):
        return send_from_directory('.', path)
    return "Not Found", 404

# --- API Routes ---

@app.route('/api/complaints', methods=['GET'])
def get_complaints():
    conn = get_db()
    c = conn.cursor()
    c.execute('SELECT * FROM complaints')
    rows = c.fetchall()
    conn.close()
    
    complaints = []
    for row in rows:
        complaint = dict(row)
        # Convert boolean fields back from 0/1 to True/False
        complaint['anonymous'] = bool(complaint['anonymous'])
        complaint['hasAttachment'] = bool(complaint['hasAttachment'])
        
        # Structure feedback correctly if it exists
        if complaint['feedback_rating'] is not None or complaint['feedback_text'] is not None:
            complaint['feedback'] = {
                'rating': complaint['feedback_rating'],
                'text': complaint['feedback_text']
            }
        else:
            complaint['feedback'] = None
            
        del complaint['feedback_rating']
        del complaint['feedback_text']
        
        complaints.append(complaint)
        
    return jsonify(complaints)

@app.route('/api/complaints', methods=['POST'])
def add_complaint():
    data = request.json
    
    conn = get_db()
    c = conn.cursor()
    try:
        c.execute('''
            INSERT INTO complaints 
            (id, title, desc, category, status, date, userId, anonymous, hasAttachment)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            data['id'], data['title'], data['desc'], data['category'], 
            data['status'], data['date'], data['userId'], 
            data['anonymous'], data['hasAttachment']
        ))
        conn.commit()
    except Exception as e:
        conn.close()
        return jsonify({"error": str(e)}), 500
        
    conn.close()
    return jsonify({"message": "Complaint added successfully"}), 201

@app.route('/api/complaints/<complaint_id>', methods=['PUT'])
def update_complaint(complaint_id):
    data = request.json
    conn = get_db()
    c = conn.cursor()
    
    try:
        if 'status' in data:
            c.execute('UPDATE complaints SET status = ? WHERE id = ?', (data['status'], complaint_id))
            
        if 'feedback' in data and data['feedback']:
            c.execute('UPDATE complaints SET feedback_rating = ?, feedback_text = ? WHERE id = ?', 
                     (data['feedback'].get('rating'), data['feedback'].get('text'), complaint_id))
                     
        conn.commit()
    except Exception as e:
        conn.close()
        return jsonify({"error": str(e)}), 500
        
    conn.close()
    return jsonify({"message": "Complaint updated successfully"}), 200

if __name__ == '__main__':
    # Run on port 8000 to match user's previous expectations
    app.run(host='0.0.0.0', port=8000, debug=True)
