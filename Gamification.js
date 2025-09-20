// Gamification.js
import { db } from "./firebaseConfig.js";
import {
  ref,
  onValue,
  query,
  orderByChild,
  limitToLast,
  get,
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";


const leaderboardBody = document.getElementById("leaderboardBody");
const achievementsList = document.getElementById("achievementsList");
const boardFilter = document.getElementById("boardFilter");
const timeFilter = document.getElementById("timeFilter");


let usersById = {};     
let pointsLogs = [];  
let achievements = [];  


function getBadge(points) {
  if (points >= 1000) return "🥇 Gold";
  if (points >= 500)  return "🥈 Silver";
  if (points >= 100)  return "🥉 Bronze";
  return "🎯 Newbie";
}

/**
 * Timeframe helpers
 */
function getStartOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
function getDaysAgoStart(days) {
  const d = new Date();
  d.setHours(0, 0, 0, 0); 
  return d.getTime() - (days * 24 * 60 * 60 * 1000);
}

function getTimeframeStart(selection) {
  switch (selection) {
    case "today":
      return getStartOfToday();              
    case "weekly":
      return getDaysAgoStart(7);  
    case "monthly":
      return getDaysAgoStart(30);            
    case "all":
    default:
      return 0;  
  }
}


function computePointsPerUser() {
  const board = boardFilter.value;       
  const tfStart = getTimeframeStart(timeFilter.value);


  const agg = {}; 
  for (const log of pointsLogs) {
    if (!log || typeof log.points !== "number" || !log.uid) continue;

    // time filter
    if (tfStart && (!log.timestamp || log.timestamp < tfStart)) continue;

    // board filter
    if (board !== "all" && log.board !== board) continue;

    agg[log.uid] = (agg[log.uid] || 0) + log.points;
  }

  
  if (timeFilter.value === "all") {
    for (const uid of Object.keys(usersById)) {
      const total = Number(usersById[uid]?.totalPoints ?? 0);
      if (!agg[uid] && total > 0 && board === "all") {
        agg[uid] = total;
      }
    }
  }

  return agg;
}

/**
 * Render leaderboard from computed aggregates + user info
 */
function renderLeaderboard() {
  const agg = computePointsPerUser();

  // Convert to array with display info
  const rows = Object.keys(usersById).map((uid) => {
    const user = usersById[uid] || {};
    const pts  = Number(agg[uid] ?? 0);
    return {
      uid,
      name: user.name || "Unknown",
      avatarUrl: user.avatarUrl || "",
      points: pts,
      badge: getBadge(pts),
    };
  });

  // Filter out users with 0 points in current view
  const nonZero = rows.filter((r) => r.points > 0);

  
  nonZero.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    return a.name.localeCompare(b.name);
  });

  // Render
  leaderboardBody.innerHTML = "";
  nonZero.forEach((row, index) => {
    const tr = document.createElement("tr");

    
    const avatarHtml = row.avatarUrl
      ? `<img src="${row.avatarUrl}" alt="${row.name}" width="24" height="24" style="vertical-align:middle;border-radius:50%;margin-right:6px;">`
      : "";

    tr.innerHTML = `
      <td>${index + 1}</td>
      <td>${avatarHtml}${escapeHtml(row.name)}</td>
      <td>${row.points}</td>
      <td>${row.badge}</td>
    `;
    leaderboardBody.appendChild(tr);
  });

  // If no data
  if (nonZero.length === 0) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="4">No data for selected filters.</td>`;
    leaderboardBody.appendChild(tr);
  }
}


function renderAchievements() {
  achievementsList.innerHTML = "";

  if (!achievements.length) {
    achievementsList.textContent = "No achievements yet.";
    return;
  }

  // Latest first
  const sorted = [...achievements].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  sorted.forEach((a) => {
    const div = document.createElement("div");
    const when = a.timestamp ? ` • ${formatRelativeTime(a.timestamp)}` : "";
    const who  = a.userName || a.uid || "Someone";
    div.textContent = `${who}: ${a.text || "Achievement"}${when}`;
    achievementsList.appendChild(div);
  });
}


function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]
  ));
}


function formatRelativeTime(ts) {
  const diffMs = Date.now() - Number(ts || 0);
  const sec = Math.round(diffMs / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const d = Math.round(hr / 24);
  return `${d}d ago`;
}


boardFilter.addEventListener("change", renderLeaderboard);
timeFilter.addEventListener("change", renderLeaderboard);


function initRealtime() {
  // Users
  const usersRef = ref(db, "users");
  onValue(usersRef, (snap) => {
    const val = snap.val() || {};
    usersById = val;
    renderLeaderboard();
  });

  
  const pointsRef = query(ref(db, "pointsLog"), orderByChild("timestamp"));
  onValue(pointsRef, (snap) => {
    const logs = [];
    snap.forEach((child) => {
      const v = child.val();
      if (v && typeof v.points === "number") logs.push(v);
    });
    pointsLogs = logs;
    renderLeaderboard();
  });

  // Achievements (show latest 30)
  const achRef = query(ref(db, "achievements"), orderByChild("timestamp"), limitToLast(30));
  onValue(achRef, (snap) => {
    const arr = [];
    snap.forEach((child) => {
      const v = child.val();
      if (v) arr.push(v);
    });
    achievements = arr;
    renderAchievements();
  });
}


initRealtime();

/* -------------------------------------------------------
   OPTIONAL: Helper to push test data (run once if needed)
   -------------------------------------------------------
   import { push } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";
   push(ref(db, "users"), { name: "Aditi", avatarUrl: "", totalPoints: 1200 });
   push(ref(db, "pointsLog"), { uid: "<aditi-uid>", board: "whiteboard", points: 50, timestamp: Date.now() });
   push(ref(db, "achievements"), { uid: "<aditi-uid>", userName: "Aditi", text: "earned 🥇 Gold Badge on Whiteboard", timestamp: Date.now() });
--------------------------------------------------------- */