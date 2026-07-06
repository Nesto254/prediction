const matchesContainer = document.getElementById("matches");
const leaderboardContainer = document.getElementById("leaderboard");
const myPredictionsContainer = document.getElementById("my-predictions");

const API_BASE = "http://localhost:5000/api";

// State
let myPredictions = JSON.parse(localStorage.getItem("myPredictions") || "[]");

async function init() {
    await loadMatches();
    await loadLeaderboard();
    renderMyPredictions();
}

async function loadMatches() {
    try {
        const response = await fetch(`${API_BASE}/matches`);
        const matches = await response.json();
        renderMatches(matches);
    } catch (err) {
        console.error("Failed to load matches", err);
        matchesContainer.innerHTML = "<p>Error loading matches.</p>";
    }
}

function renderMatches(matches) {
    matchesContainer.innerHTML = "";
    matches.forEach(match => {
        const div = document.createElement("div");
        div.className = "match";
        
        const existingPrediction = myPredictions.find(p => p.matchId === match.id);
        
        div.innerHTML = `
            <h3>${match.teamA} vs ${match.teamB}</h3>
            <div class="button-group">
                <button 
                    class="${existingPrediction?.prediction === match.teamA ? 'active' : ''}" 
                    onclick="submitPrediction(${match.id}, '${match.teamA}')"
                >${match.teamA}</button>
                <button 
                    class="${existingPrediction?.prediction === match.teamB ? 'active' : ''}" 
                    onclick="submitPrediction(${match.id}, '${match.teamB}')"
                >${match.teamB}</button>
            </div>
        `;
        matchesContainer.appendChild(div);
    });
}

async function loadLeaderboard() {
    try {
        const response = await fetch(`${API_BASE}/leaderboard`);
        const leaderboard = await response.json();
        renderLeaderboard(leaderboard);
    } catch (err) {
        console.error("Failed to load leaderboard", err);
    }
}

function renderLeaderboard(leaderboard) {
    if (!leaderboard.length) {
        leaderboardContainer.innerHTML = "<p>No predictions yet.</p>";
        return;
    }
    
    leaderboardContainer.innerHTML = leaderboard.map(item => `
        <div class="leaderboard-item">
            <span>${item.team}</span>
            <span class="votes">${item.votes} votes</span>
        </div>
    `).join("");
}

async function submitPrediction(matchId, prediction) {
    try {
        const response = await fetch(`${API_BASE}/predict`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ matchId, prediction })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Update local storage
            const index = myPredictions.findIndex(p => p.matchId === matchId);
            if (index > -1) {
                myPredictions[index].prediction = prediction;
            } else {
                myPredictions.push({ matchId, prediction });
            }
            localStorage.setItem("myPredictions", JSON.stringify(myPredictions));
            
            // Refresh UI
            await loadMatches();
            await loadLeaderboard();
            renderMyPredictions();
        }
    } catch (err) {
        console.error("Failed to submit prediction", err);
        alert("Connection error. Is the backend running?");
    }
}

function renderMyPredictions() {
    if (!myPredictions.length) {
        myPredictionsContainer.innerHTML = "<p>No predictions made.</p>";
        return;
    }
    
    myPredictionsContainer.innerHTML = myPredictions.map(p => `
        <div class="prediction-item">
            <span>Match #${p.matchId}</span>
            <strong>${p.prediction}</strong>
        </div>
    `).join("");
}

init();