// whiteboard.js
import { db } from "./firebaseConfig.js";
import { ref, push, onChildAdded, onChildRemoved, remove, get, set }
  from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

const canvas = document.getElementById("whiteboard");
const ctx = canvas.getContext("2d");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let currentTool = null;   
let drawOrder = [];  
let redoStack = [];    

// 🟦 Rectangle Button
document.querySelector('[data-tool="rect"]').addEventListener("click", () => {
  currentTool = "rect";
  const x = 100, y = 100, w = 120, h = 80;

  const newRef = push(ref(db, "whiteboard"), { tool: "rect", x, y, w, h });
  drawOrder.push(newRef.key);
  redoStack = []; 
});

// 🟠 Circle Button
document.querySelector('[data-tool="circle"]').addEventListener("click", () => {
  currentTool = "circle";
  const x = 250, y = 150, r = 50;

  const newRef = push(ref(db, "whiteboard"), { tool: "circle", x, y, r });
  drawOrder.push(newRef.key);
  redoStack = [];
});

// 📝 Text Button
document.querySelector('[data-tool="text"]').addEventListener("click", () => {
  currentTool = "text";
  alert("Click anywhere on the canvas to add text!");
});
// 🖊️ Pen Button
document.querySelector('[data-tool="pen"]').addEventListener("click", () => {
  currentTool = "pen";
});

// Canvas click → Text likhna
canvas.addEventListener("click", (e) => {
  if (currentTool === "text") {
    const text = prompt("Enter your text:");
    if (text) {
      const x = e.offsetX, y = e.offsetY;

      const newRef = push(ref(db, "whiteboard"), { tool: "text", text, x, y });
      drawOrder.push(newRef.key);
      redoStack = [];
    }
  }
});
let drawing = false;
let lastX = 0;
let lastY = 0;

canvas.addEventListener("mousedown", (e) => {
  if (currentTool === "pen") {
    drawing = true;
    lastX = e.offsetX;
    lastY = e.offsetY;
  }
});

canvas.addEventListener("mousemove", async (e) => {
  if (currentTool === "pen" && drawing) {
    const x = e.offsetX;
    const y = e.offsetY;

    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(x, y);
    ctx.stroke();

    const newRef = await push(ref(db, "whiteboard"), { 
      tool: "pen", x1: lastX, y1: lastY, x2: x, y2: y 
    });
    drawOrder.push(newRef.key);
    redoStack = [];

    lastX = x;
    lastY = y;
  }
});

canvas.addEventListener("mouseup", () => {
  if (currentTool === "pen") drawing = false;
});

canvas.addEventListener("mouseout", () => {
  if (currentTool === "pen") drawing = false;
});

// 🟡 Undo Button
document.getElementById("undo").addEventListener("click", () => {
  if (drawOrder.length > 0) {
    const lastKey = drawOrder.pop(); 
    redoStack.push(lastKey);        
    remove(ref(db, "whiteboard/" + lastKey)); 
  }
});

// 🔴 Redo Button
document.getElementById("redo").addEventListener("click", async () => {
  if (redoStack.length > 0) {
    const key = redoStack.pop(); 
    const snapshot = await get(ref(db, "whiteboardBackup/" + key));
    if (snapshot.exists()) {
      const data = snapshot.val();
      const newRef = push(ref(db, "whiteboard"), data); 
      drawOrder.push(newRef.key);
    }
  }
});

// 🔄 Redraw Canvas
async function redrawCanvas() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const snapshot = await get(ref(db, "whiteboard"));
  if (snapshot.exists()) {
    snapshot.forEach((snap) => {
      const data = snap.val();
      if (data.tool === "rect") ctx.strokeRect(data.x, data.y, data.w, data.h);
      if (data.tool === "circle") {
        ctx.beginPath();
        ctx.arc(data.x, data.y, data.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (data.tool === "text") {
        ctx.font = "20px Arial";
        ctx.fillText(data.text, data.x, data.y);
      }
      if (data.tool === "pen") {
  ctx.beginPath();
  ctx.moveTo(data.x1, data.y1);
  ctx.lineTo(data.x2, data.y2);
  ctx.stroke();
}
    });
  }
}

// 🔁 Firebase realtime sync
onChildAdded(ref(db, "whiteboard"), (snapshot) => {
  const data = snapshot.val();
  if (!drawOrder.includes(snapshot.key)) drawOrder.push(snapshot.key);


set(ref(db, "whiteboardBackup/" + snapshot.key), data);

  if (data.tool === "rect") ctx.strokeRect(data.x, data.y, data.w, data.h);
  if (data.tool === "circle") {
    ctx.beginPath();
    ctx.arc(data.x, data.y, data.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (data.tool === "text") {
    ctx.font = "20px Arial";
    ctx.fillText(data.text, data.x, data.y);
  }
});


onChildRemoved(ref(db, "whiteboard"), () => {
  redrawCanvas();
});
document.getElementById("shareLink").addEventListener("click", () => {
  
  const shareURL = window.location.href;

  
  navigator.clipboard.writeText(shareURL)
    .then(() => {
      alert("Link copied! Share it with others.");
    })
    .catch((err) => {
      console.error("Could not copy link: ", err);
    });
});
document.getElementById("exit").addEventListener("click", () => {
  
  window.location.href = "dashboard.html";
});