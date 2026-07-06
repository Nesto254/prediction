require('dotenv').config();
const path = require('path');
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const app = express();

app.use(cors());
app.use(express.json());

// MongoDB Connection
const MONGO_URI = process.env.MONGODB_URI;
let useMongo = false;
if (MONGO_URI) {
  mongoose.connect(MONGO_URI)
    .then(() => { console.log("Connected to MongoDB"); useMongo = true; })
    .catch(err => console.error("Could not connect to MongoDB", err));
}

// Prediction Schema
const PredictionSchema = new mongoose.Schema({
  matchId: Number,
  prediction: String,
  timestamp: { type: Date, default: Date.now }
});

const Prediction = mongoose.model('Prediction', PredictionSchema);

// In-memory fallback for local development
let memoryPredictions = [];

let matches = [
  { id: 1, teamA: "Team Alpha", teamB: "Team Beta" },
  { id: 2, teamA: "Team Gamma", teamB: "Team Delta" }
];

app.get("/api/matches", (req, res) => res.json(matches));

app.post("/api/predict", async (req, res) => {
  const { matchId, prediction } = req.body;
  
  try {
    if (useMongo) {
      const newPrediction = new Prediction({ matchId, prediction });
      await newPrediction.save();
    } else {
      const index = memoryPredictions.findIndex(p => p.matchId === matchId);
      if (index > -1) {
        memoryPredictions[index].prediction = prediction;
      } else {
        memoryPredictions.push({ matchId, prediction, timestamp: new Date() });
      }
    }
    res.json({ success: true, message: `Prediction recorded for Match ${matchId}` });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to save prediction" });
  }
});

app.get("/api/leaderboard", async (req, res) => {
  try {
    let leaderboard;
    if (useMongo) {
      leaderboard = await Prediction.aggregate([
        { $group: { _id: "$prediction", votes: { $sum: 1 } } },
        { $project: { team: "$_id", votes: 1, _id: 0 } },
        { $sort: { votes: -1 } }
      ]);
    } else {
      const counts = {};
      for (const p of memoryPredictions) {
        counts[p.prediction] = (counts[p.prediction] || 0) + 1;
      }
      leaderboard = Object.entries(counts)
        .map(([team, votes]) => ({ team, votes }))
        .sort((a, b) => b.votes - a.votes);
    }
    res.json(leaderboard);
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to fetch leaderboard" });
  }
});

// Serve frontend static files
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// For local testing
if (process.env.NODE_ENV !== 'production') {
  app.listen(5000, () => console.log("Server running on http://localhost:5000"));
}

module.exports = app;
