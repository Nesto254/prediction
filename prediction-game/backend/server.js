const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json());

const PREDICTIONS_FILE = path.join(__dirname, "predictions.json");

let matches = [
  { id: 1, teamA: "Team Alpha", teamB: "Team Beta" },
  { id: 2, teamA: "Team Gamma", teamB: "Team Delta" }
];

let predictions = [];

// Load existing predictions
if (fs.existsSync(PREDICTIONS_FILE)) {
  try {
    predictions = JSON.parse(fs.readFileSync(PREDICTIONS_FILE, "utf8"));
  } catch (err) {
    console.error("Error reading predictions file:", err);
    predictions = [];
  }
}

app.get("/matches", (req, res) => res.json(matches));

app.post("/predict", (req, res) => {
  const { matchId, prediction } = req.body;
  
  const newPrediction = { 
    matchId, 
    prediction, 
    timestamp: new Date().toISOString() 
  };
  
  predictions.push(newPrediction);
  
  // Persist to file
  try {
    fs.writeFileSync(PREDICTIONS_FILE, JSON.stringify(predictions, null, 2));
    res.json({
      success: true,
      message: `Prediction recorded for Match ${matchId}`,
      prediction
    });
  } catch (err) {
    console.error("Error saving prediction:", err);
    res.status(500).json({ success: false, message: "Failed to save prediction" });
  }
});

app.get("/leaderboard", (req, res) => {
  const counts = {};
  predictions.forEach(p => {
    counts[p.prediction] = (counts[p.prediction] || 0) + 1;
  });
  
  const leaderboard = Object.keys(counts)
    .map(team => ({ team, votes: counts[team] }))
    .sort((a, b) => b.votes - a.votes);
    
  res.json(leaderboard);
});

app.listen(5000, () => console.log("Server running on port 5000"));