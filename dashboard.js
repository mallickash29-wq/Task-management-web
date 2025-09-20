
import { db, auth } from "./firebaseConfig.js";
import { ref, onChildAdded, onValue, update, remove, push } 
  from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";
import { signOut, deleteUser, onAuthStateChanged } 
  from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";


let currentUserUid = null;

onAuthStateChanged(auth, (user) => {
  if (user) {
    currentUserUid = user.uid;   
  renderRecentBoards();
renderRecentActivity();
  } else {
    window.location.href = "login.html";
  }
});


document.addEventListener("DOMContentLoaded", () => {
  renderRecentBoards();
});


const templateSelector = document.getElementById("templateSelector");
const templateSection = document.getElementById("templateSection"); 


// ===== 2️⃣ Workspace Switcher =====
const workspaceSwitcher = document.getElementById("workspaceSwitcher");

workspaceSwitcher.addEventListener("change", (e) => {
  const selectedWorkspace = e.target.value;

  switch (selectedWorkspace) {
    case "whiteboard":
      window.location.href = "whiteboard.html";
      break;
    case "calendar":
      window.location.href = "calendar.html";
      break;
    case "boards":
      window.location.href = "board.html";
      break;
    case "cards":
      window.location.href = "card.html";
      break;
    default:
      console.log("Unknown workspace selected");
  }
});



// ===== 4️⃣ Notifications =====
const notificationBell = document.getElementById("notificationBell");
const notificationDropdown = document.getElementById("notificationDropdown");
const notificationList = document.getElementById("notificationList");
const notificationCount = document.getElementById("notificationCount");

let unreadCount = 0;

// Toggle dropdown on bell click
notificationBell.addEventListener("click", () => {
  notificationDropdown.style.display = notificationDropdown.style.display === "block" ? "none" : "block";
  if (notificationDropdown.style.display === "block") {
    unreadCount = 0;
    notificationCount.textContent = unreadCount;
  }
});



// ===== 👋 Dummy Welcome Notification =====
document.addEventListener("DOMContentLoaded", () => {
  const welcomeLi = document.createElement("li");
  welcomeLi.textContent = "🎉 Welcome to your dashboard!";
  welcomeLi.style.fontWeight = "bold";
  notificationList.prepend(welcomeLi);

  unreadCount++;
  notificationCount.textContent = unreadCount;
});

// ===== ⚡ Network Status Notifications =====
window.addEventListener("offline", () => {
  let offlineMsg = document.getElementById("offlineMsg");
  if (!offlineMsg) {
    let li = document.createElement("li");
    li.id = "offlineMsg";
    li.style.color = "red";
    li.style.fontWeight = "bold";
    li.textContent = "⚠️ You are offline – changes will sync when online.";
    notificationList.prepend(li);
    unreadCount++;
    notificationCount.textContent = unreadCount;
  }
});

window.addEventListener("online", () => {
  let offlineMsg = document.getElementById("offlineMsg");
  if (offlineMsg) {
    offlineMsg.remove();
    if (unreadCount > 0) {
      unreadCount--;
      notificationCount.textContent = unreadCount;
    }

    let li = document.createElement("li");
    li.textContent = "✅ Back online – all changes are synced.";
    li.style.color = "green";
    li.style.fontWeight = "bold";
    notificationList.prepend(li);
    unreadCount++;
    notificationCount.textContent = unreadCount;
  }
});




const profileIcon = document.getElementById("profileIcon");
const profileDropdown = document.getElementById("profileDropdown");
const profileOption = document.getElementById("profileOption");
const logoutOption = document.getElementById("logoutOption");
const deleteAccountOption = document.getElementById("deleteAccountOption");
const leaderboardOption = document.getElementById("leaderboardOption");

// Toggle dropdown on profile icon click
profileIcon.addEventListener("click", () => {
  if (profileDropdown.style.display === "block") {
    profileDropdown.style.display = "none";
  } else {

    const rect = profileIcon.getBoundingClientRect();

    
    profileDropdown.style.position = "fixed";
    profileDropdown.style.top = rect.bottom + "px";
    profileDropdown.style.left = (rect.right - profileDropdown.offsetWidth) + "px";

    profileDropdown.style.display = "block";
  }
});


document.addEventListener("click", (e) => {
  if (!profileIcon.contains(e.target) && !profileDropdown.contains(e.target)) {
    profileDropdown.style.display = "none";
  }
});



// Your Profile → redirect
profileOption.addEventListener("click", () => {
  window.location.href = "profile.html";
});

// Logout → Firebase logout
logoutOption.addEventListener("click", () => {
  const confirmLogout = confirm("Are you sure you want to logout?");
  
  if (confirmLogout) {
    signOut(auth)
      .then(() => {
        alert("Logged out successfully!");
        window.location.href = "auth.html";
      })
      .catch(error => console.log(error));
  }
});

// Delete Account → Firebase delete
deleteAccountOption.addEventListener("click", () => {
  const confirmDelete = confirm("⚠️ Are you sure you want to delete your account? This action cannot be undone!");

  if (confirmDelete) {
    const user = auth.currentUser;
    if (user) {
      deleteUser(user)
        .then(() => {
          alert("Your account has been deleted successfully.");
          window.location.href = "auth.html";  
        })
        .catch(error => console.log(error));
    }
  }
});

// Leaderboard → redirect
leaderboardOption.addEventListener("click", () => {
  window.location.href = "Gamification.html";
});

// ===== 6️⃣ Dark/Light Mode =====
const themeToggle = document.getElementById("themeToggle");
const body = document.body;


if (localStorage.getItem("theme") === "dark") {
  body.classList.add("dark");
  themeToggle.textContent = "☀️"; // Light mode icon
} else {
  themeToggle.textContent = "🌙"; // Dark mode icon
}

// Toggle theme on click
themeToggle.addEventListener("click", () => {
  body.classList.toggle("dark");

  if (body.classList.contains("dark")) {
    localStorage.setItem("theme", "dark");
    themeToggle.textContent = "☀️";
  } else {
    localStorage.setItem("theme", "light");
    themeToggle.textContent = "🌙";
  }
});
const boardList = document.getElementById("boardList");

auth.onAuthStateChanged(user => {
  if (user) {
    const boardsRef = ref(db, `users/${user.uid}/boards`);
    onValue(boardsRef, (snapshot) => {
      boardList.innerHTML = "";

      snapshot.forEach(childSnapshot => {
        const board = childSnapshot.val();
          const key = childSnapshot.key;   


        const div = document.createElement("div");
        div.classList.add("board-card");
        div.style.border = "1px solid #ccc";
        div.style.padding = "10px";
        div.style.margin = "10px";
        div.style.borderRadius = "8px";
        div.style.background = board.background || "#f9f9f9";

div.innerHTML = `
  <h3>${board.title}</h3>
  <p>${board.cards ? board.cards.length : 0} cards</p>
  <small>Created: ${new Date(board.createdAt).toLocaleString()}</small>
  <br>
  <button class="delete-board" data-id="${key}">🗑 Delete</button>
`;
        
        div.addEventListener("click", () => {
  saveRecentBoard(key, board.title);
  saveActivity(`Opened board: ${board.title}`);  
  window.location.href = `board.html?boardId=${key}`;
});
const deleteBtn = div.querySelector(".delete-board");
deleteBtn.addEventListener("click", (e) => {
  e.stopPropagation(); 
  if (confirm("Are you sure you want to delete this board?")) {
    const userId = user.uid;
    remove(ref(db, `users/${user.uid}/boards/${key}`))
  .then(() => {
    saveActivity(`Deleted board: ${board.title}`);  
    alert("Board deleted successfully!");
  })
      .catch((error) => {
        console.error("Error deleting board:", error);
      });
  }
});


        boardList.appendChild(div);
      });
    });
  } else {
    boardList.innerHTML = "<p>Please login to see your boards.</p>";
  }
});

document.getElementById("addBoardBtn").addEventListener("click", async () => {
  const user = auth.currentUser;
  if (!user) { alert("Please login first!"); return; }

  
  const newRef = push(ref(db, `users/${user.uid}/boards`));
  const newKey = newRef.key;
  
  const boardData = {
    title: "Untitled Board",
    createdAt: Date.now(),
    cards: []
  };

  await update(newRef, boardData);

  
  saveActivity(`Added board: ${boardData.title}`);

  // redirect
  window.location.href = `board.html?boardId=${newKey}`;
});
// ===== 🔍 Search Functionality =====
const searchInput = document.getElementById("searchInput");

searchInput.addEventListener("input", () => {
  const query = searchInput.value.toLowerCase().trim();

  document.querySelectorAll(".board-card").forEach(el => {
    if (query === "" || el.textContent.toLowerCase().includes(query)) {
      el.style.display = "block";   
    } else {
      el.style.display = "none";    
    }
  });
});


const templates = {
  template1: ``,
  template2: ``,
  template3: ``
};

function createProjectPlanUI(templateId) {
  templateSection.innerHTML = `
    <h2>📊 Project Plan</h2>
    <textarea id="projectPlanInput" rows="8" style="width:100%;" placeholder="Write your project plan here..."></textarea>
    <div style="margin-top:8px;">
      <button id="saveTemplateBtn">💾 Save</button>
      <button id="deleteTemplateBtn">🗑 Delete</button>
    </div>
  `;

  const dbPath = `users/${currentUserUid}/templates/${templateId}`;
  onValue(ref(db, dbPath), (snap) => {
    const el = document.getElementById("projectPlanInput");
    if (!el) return;
    if (snap.exists()) {
      const data = snap.val();
      el.value = data.content || "";
    } else {
      el.value = "";
    }
  });

  document.getElementById("saveTemplateBtn").addEventListener("click", () => {
    if (!currentUserUid) return alert("Please log in to save.");
    const content = document.getElementById("projectPlanInput").value;
    update(ref(db, dbPath), { content })
      .then(() => alert("Saved"))
      .catch(e => console.error(e));
  });

  document.getElementById("deleteTemplateBtn").addEventListener("click", () => {
    if (!currentUserUid) return alert("Please log in to delete.");
    if (!confirm("Delete saved Project Plan?")) return;
    remove(ref(db, dbPath))
      .then(() => {
        document.getElementById("projectPlanInput").value = "";
        alert("Deleted");
      })
      .catch(e => console.error(e));
  });
}

function createWeeklyPlannerUI(templateId) {
  templateSection.innerHTML = `
    <h2>📅 Weekly Planner</h2>
    <div id="weekWrapper">
      ${["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"].map(day =>
        `<div style="margin-bottom:6px;">
           <label style="min-width:80px;display:inline-block">${day}:</label>
           <input class="dayInput" id="day-${day}" style="width:70%;" placeholder="Tasks for ${day}">
         </div>`
      ).join("")}
    </div>
    <div style="margin-top:8px;">
      <button id="saveTemplateBtn">💾 Save</button>
      <button id="deleteTemplateBtn">🗑 Delete</button>
    </div>
  `;

  const dbPath = `users/${currentUserUid}/templates/${templateId}`;

  onValue(ref(db, dbPath), (snap) => {
    if (!snap.exists()) {
      document.querySelectorAll(".dayInput").forEach(i=>i.value="");
      return;
    }
    const data = snap.val();
    const week = data.week || {};
    ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"].forEach(day => {
      const el = document.getElementById(`day-${day}`);
      if (el) el.value = week[day] || "";
    });
  });

  document.getElementById("saveTemplateBtn").addEventListener("click", () => {
    if (!currentUserUid) return alert("Please log in to save.");
    const week = {};
    ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"].forEach(day => {
      const val = document.getElementById(`day-${day}`).value || "";
      week[day] = val;
    });
    update(ref(db, dbPath), { week })
      .then(()=> alert("Saved"))
      .catch(e => console.error(e));
  });

  document.getElementById("deleteTemplateBtn").addEventListener("click", () => {
    if (!currentUserUid) return alert("Please log in to delete.");
    if (!confirm("Delete saved Weekly Planner?")) return;
    remove(ref(db, dbPath))
      .then(() => {
        document.querySelectorAll(".dayInput").forEach(i=>i.value="");
        alert("Deleted");
      })
      .catch(e => console.error(e));
  });
}

function createTodoUI(templateId) {
  templateSection.innerHTML = `
    <h2>✅ To-Do List</h2>
    <ul id="todoList" style="padding-left:0;"></ul>
    <div style="margin-top:8px;">
      <button id="addTaskBtn">➕ Add Task</button>
      <button id="saveTemplateBtn">💾 Save</button>
      <button id="deleteTemplateBtn">🗑 Delete</button>
    </div>
  `;

  const listEl = document.getElementById("todoList");
  const dbPath = `users/${currentUserUid}/templates/${templateId}`;

  function addTaskToDom(taskObj){
    const li = document.createElement("li");
    li.style.display = "flex";
    li.style.alignItems = "center";
    li.style.marginBottom = "6px";
    li.innerHTML = `
      <input type="checkbox" class="taskDone" ${taskObj && taskObj.done ? "checked" : ""} />
      <input type="text" class="taskText" value="${taskObj && taskObj.text ? taskObj.text.replace(/"/g, '&quot;') : ''}" style="flex:1;margin-left:8px;" />
      <button class="delTask" style="margin-left:6px;">✖</button>
    `;
    listEl.appendChild(li);

    li.querySelector(".delTask").addEventListener("click", ()=> li.remove());
  }

  onValue(ref(db, dbPath), (snap) => {
    listEl.innerHTML = "";
    if (!snap.exists()) {
      addTaskToDom({ text: "Sample Task 1", done: false });
      addTaskToDom({ text: "Sample Task 2", done: true });
      return;
    }
    const data = snap.val();
    const tasks = data.tasks || [];
    if (tasks.length === 0) {
      addTaskToDom({ text: "No tasks yet", done: false });
    } else {
      tasks.forEach(t => addTaskToDom(t));
    }
  });

  document.getElementById("addTaskBtn").addEventListener("click", () => {
    addTaskToDom({ text: "", done: false });
  });

  document.getElementById("saveTemplateBtn").addEventListener("click", () => {
    if (!currentUserUid) return alert("Please log in to save.");
    const tasks = [];
    document.querySelectorAll("#todoList > li").forEach(li => {
      const text = li.querySelector(".taskText")?.value || "";
      const done = !!li.querySelector(".taskDone")?.checked;
      if (text.trim() !== "") tasks.push({ text: text.trim(), done });
    });
    update(ref(db, dbPath), { tasks })
      .then(()=> alert("Saved"))
      .catch(e => console.error(e));
  });

  document.getElementById("deleteTemplateBtn").addEventListener("click", () => {
    if (!currentUserUid) return alert("Please log in to delete.");
    if (!confirm("Delete saved To-Do List?")) return;
    remove(ref(db, dbPath))
      .then(() => {
        document.getElementById("todoList").innerHTML = "";
        alert("Deleted");
      })
      .catch(e => console.error(e));
  });
}

templateSelector.addEventListener("change", (e) => {
  const value = e.target.value;
  if (!value) {
  templateSection.innerHTML = "<p>Please choose a template.</p>";
  return;
}

  if (!currentUserUid) {
    console.warn("currentUserUid not set yet; saving will require login.");
  }

  if (value === "template1") {
    createProjectPlanUI(value);
  } else if (value === "template2") {
    createWeeklyPlannerUI(value);
  } else if (value === "template3") 
    createTodoUI(value);
else {
  templateSection.innerHTML = templates[value] || "<p>Template not found</p>";
}
});
// ===== 📝 Save Activity =====
function saveActivity(actionText) {
  if (!currentUserUid) return;
  const activityRef = ref(db, `users/${currentUserUid}/activity`);
  const newRef = push(activityRef);
  const activityObj = {
    text: actionText,
    timestamp: Date.now()
  };
  update(newRef, activityObj);
}

// ===== 🕒 Recently Opened Boards =====
function saveRecentBoard(boardId, boardName) {
  if (!currentUserUid) return;
  let recent = JSON.parse(localStorage.getItem("recentBoards")) || [];

  
  recent = recent.filter(b => b.id !== boardId);

  
  recent.unshift({ id: boardId, name: boardName });

  
  if (recent.length > 5) recent = recent.slice(0, 5);

  localStorage.setItem("recentBoards", JSON.stringify(recent));
  renderRecentBoards();
}

function renderRecentBoards() {
  const container = document.getElementById("recentBoards");
  container.innerHTML = "";

  let recent = JSON.parse(localStorage.getItem("recentBoards")) || [];
  if (recent.length === 0) {
    container.innerHTML = "<p>No recently opened boards</p>";
    return;
  }

  recent.forEach(board => {
    const div = document.createElement("div");
    div.classList.add("recent-board");
    div.style.border = "1px solid #ccc";
    div.style.padding = "8px";
    div.style.margin = "5px";
    div.style.borderRadius = "6px";
    div.style.cursor = "pointer";
    div.textContent = board.name;

    // click → open the board
    div.addEventListener("click", () => {
      window.location.href = `board.html?boardId=${board.id}`;
    });

    container.appendChild(div);
  });
}

// ===== 🕒 Render Recent Activity =====
function renderRecentActivity() {
  const logEl = document.getElementById("activityLog");
  if (!logEl) return; 
  logEl.innerHTML = "";

  if (!currentUserUid) return;
  const activityRef = ref(db, `users/${currentUserUid}/activity`);

  onChildAdded(activityRef, (snapshot) => {
    const activity = snapshot.val();
    const li = document.createElement("li");
    li.textContent = `${activity.text} — ${new Date(activity.timestamp).toLocaleString()}`;
    logEl.prepend(li); 
  });
}
// ===== 🗑 Clear Recently Opened Boards =====
const clearRecentBtn = document.getElementById("clearRecentBtn");
if (clearRecentBtn) {
  clearRecentBtn.addEventListener("click", () => {
    localStorage.removeItem("recentBoards");
    renderRecentBoards();
  });
}
// ===== 🗑 Clear Recent Activity =====
const clearActivityBtn = document.getElementById("clearActivityBtn");
if (clearActivityBtn) {
  clearActivityBtn.addEventListener("click", () => {
    if (!currentUserUid) return alert("Please login first!");
    if (!confirm("⚠️ Are you sure you want to clear all activity?")) return;

    const activityRef = ref(db, `users/${currentUserUid}/activity`);
    remove(activityRef)
      .then(() => {
        document.getElementById("activityLog").innerHTML = "";
        alert("All recent activity cleared!");
      })
      .catch(err => console.error("Error clearing activity:", err));
  });
}