import express from 'express';
import { WebSocketServer } from 'ws';
import { setupWSConnection } from 'y-websocket/bin/utils.js';

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(express.json());

// Basic route
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// WebSocket server for Yjs
const wss = new WebSocketServer({ port: 1234 });

wss.on('connection', (ws, req) => {
  setupWSConnection(ws, req);
  console.log('Yjs WebSocket connection established');
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
  console.log(`Yjs WebSocket server on port 1234`);
});