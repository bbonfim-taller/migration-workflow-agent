export interface MigrationSample {
  name: string;
  sourceFramework: string;
  targetFramework: string;
  description: string;
  files: { path: string; content: string }[];
}

export const MIGRATION_SAMPLES: MigrationSample[] = [
  {
    name: "React Class Components to React Hooks",
    sourceFramework: "React (Class Components)",
    targetFramework: "React (Hooks)",
    description: "Convert a classic React class component with lifecycle state (componentDidMount, componentDidUpdate) and inline handlers into functional hook equivalents with AbortController cleanups.",
    files: [
      {
        path: "src/components/UserProfile.jsx",
        content: `import React, { Component } from 'react';
import { fetchUserData, updateStatus } from '../utils/api';

class UserProfile extends Component {
  constructor(props) {
    super(props);
    this.state = {
      user: null,
      isLoading: true,
      error: null,
      statusMessage: '',
      isSaving: false
    };
    this.handleStatusChange = this.handleStatusChange.bind(this);
    this.saveStatus = this.saveStatus.bind(this);
  }

  componentDidMount() {
    this.loadUser(this.props.userId);
  }

  componentDidUpdate(prevProps) {
    if (prevProps.userId !== this.props.userId) {
      this.loadUser(this.props.userId);
    }
  }

  loadUser(userId) {
    this.setState({ isLoading: true, error: null });
    fetchUserData(userId)
      .then(data => {
        this.setState({ user: data, isLoading: false, statusMessage: data.status || '' });
      })
      .catch(err => {
        this.setState({ error: 'Failed to fetch user profiles.', isLoading: false });
      });
  }

  handleStatusChange(e) {
    this.setState({ statusMessage: e.target.value });
  }

  saveStatus() {
    this.setState({ isSaving: true });
    updateStatus(this.props.userId, this.state.statusMessage)
      .then(() => {
        this.setState({ isSaving: false });
        alert('Status updated successfully!');
      })
      .catch(() => {
        this.setState({ isSaving: false, error: 'Failed to sync status.' });
      });
  }

  render() {
    const { user, isLoading, error, statusMessage, isSaving } = this.state;

    if (isLoading) return <div className="spinner">Loading user profile...</div>;
    if (error) return <div className="error-alert">{error}</div>;
    if (!user) return <div>No profile found.</div>;

    return (
      <div className="profile-card">
        <img src={user.avatarUrl} alt={user.name} className="avatar" />
        <h2>{user.name}</h2>
        <p className="email">{user.email}</p>
        
        <div className="status-editor">
          <label>Update Status:</label>
          <input 
            type="text" 
            value={statusMessage} 
            onChange={this.handleStatusChange} 
            disabled={isSaving}
          />
          <button onClick={this.saveStatus} disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Update'}
          </button>
        </div>
      </div>
    );
  }
}

export default UserProfile;`
      },
      {
        path: "src/utils/api.js",
        content: `export function fetchUserData(userId) {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        id: userId,
        name: "Devon Lane",
        email: "devon.lane@example.com",
        avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80",
        status: "Coding the night away 🚀"
      });
    }, 1200);
  });
}

export function updateStatus(userId, status) {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({ success: true, newStatus: status });
    }, 800);
  });
}`
      }
    ]
  },
  {
    name: "Express CJS to Express ES Modules & TS",
    sourceFramework: "Express CJS (JavaScript)",
    targetFramework: "Express ES Modules & TS",
    description: "Migrate an old Express JS server file using CommonJS require() syntax into ES Modules with structured TypeScript typing, safety interfaces, and async/await handlers.",
    files: [
      {
        path: "server.js",
        content: `const express = require('express');
const { fetchUsers, createUser } = require('./db');

const app = express();
app.use(express.json());

app.get('/api/users', function(req, res) {
  fetchUsers(function(err, users) {
    if (err) {
      return res.status(500).json({ error: 'Database read failed' });
    }
    res.json(users);
  });
});

app.post('/api/users', function(req, res) {
  const newUser = req.body;
  if (!newUser.username || !newUser.email) {
    return res.status(400).json({ error: 'Missing username or email' });
  }
  
  createUser(newUser, function(err, result) {
    if (err) {
      return res.status(500).json({ error: 'Database save failed' });
    }
    res.status(201).json(result);
  });
});

app.listen(3010, function() {
  console.log('Legacy CJS Server listening on port 3010');
});`
      },
      {
        path: "db.js",
        content: `const users = [
  { id: 1, username: 'alice', email: 'alice@example.com' },
  { id: 2, username: 'bob', email: 'bob@example.com' }
];

function fetchUsers(callback) {
  setTimeout(() => {
    callback(null, users);
  }, 100);
}

function createUser(userData, callback) {
  setTimeout(() => {
    const newUser = { id: users.length + 1, ...userData };
    users.push(newUser);
    callback(null, newUser);
  }, 100);
}

module.exports = {
  fetchUsers,
  createUser
};`
      }
    ]
  },
  {
    name: "Python Flask to FastAPI",
    sourceFramework: "Python (Flask)",
    targetFramework: "FastAPI",
    description: "Convert synchronous Flask routes and request handlers with manual JSON construction into async FastAPI routes utilizing pydantic models for structured requests, parameter validation, and documentation generation.",
    files: [
      {
        path: "app.py",
        content: `from flask import Flask, request, jsonify, abort

app = Flask(__name__)

# Simple in-memory storage
items = {
    "1": {"name": "Laptop", "price": 999.99, "quantity": 10},
    "2": {"name": "Smartphone", "price": 499.99, "quantity": 25}
}

@app.route('/items/<item_id>', methods=['GET'])
def get_item(item_id):
    item = items.get(item_id)
    if not item:
        abort(404, description="Item not found")
    return jsonify({"id": item_id, **item})

@app.route('/items', methods=['POST'])
def add_item():
    if not request.json or 'name' not in request.json or 'price' not in request.json:
        abort(400, description="Invalid request payload")
        
    new_id = str(len(items) + 1)
    new_item = {
        "name": request.json['name'],
        "price": float(request.json['price']),
        "quantity": int(request.json.get('quantity', 0))
    }
    items[new_id] = new_item
    return jsonify({"id": new_id, **new_item}), 201

if __name__ == '__main__':
    app.run(port=8080)`
      }
    ]
  }
];
