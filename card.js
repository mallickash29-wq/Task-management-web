import { db, storage } from "./firebaseConfig.js";
import { ref, get, update, push, set } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";
import { ref as sRef, uploadBytes, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";




const urlParams = new URLSearchParams(window.location.search);
let cardId = urlParams.get("cardId");

let cardRef;

const boardId = urlParams.get("boardId");


if (cardId) {
  
  cardRef = ref(db, `boards/${boardId}/cards/${cardId}`);

} else {
  
  const newCardRef = push(ref(db, `boards/${boardId}/cards`));

  cardId = newCardRef.key;
  cardRef = newCardRef;


  
  window.history.replaceState({}, "", `card.html?boardId=${boardId}&cardId=${cardId}`);

}

const cardTitleEl = document.getElementById("cardTitle");
const saveTitleBtn = document.getElementById("saveTitleBtn");
const coverInput = document.getElementById("coverInput");
const saveCoverBtn = document.getElementById("saveCoverBtn");
const coverImageEl = document.getElementById("coverImage");

const descriptionInput = document.getElementById("descriptionInput");
const saveDescriptionBtn = document.getElementById("saveDescriptionBtn");

const attachmentInput = document.getElementById("attachmentInput");
const uploadAttachmentBtn = document.getElementById("uploadAttachmentBtn");
const attachmentsList = document.getElementById("attachmentsList");
const commentInput = document.getElementById("commentInput");
const sendCommentBtn = document.getElementById("sendCommentBtn");
const commentsList = document.getElementById("commentsList");
const checklistInput = document.getElementById("checklistInput");
const addChecklistBtn = document.getElementById("addChecklistBtn");
const checklistEl = document.getElementById("checklist");
const progressBar = document.getElementById("progressBar");
const progressText = document.getElementById("progressText");
const assigneeName = document.getElementById("assigneeName");
const assigneeEmail = document.getElementById("assigneeEmail");
const addAssigneeBtn = document.getElementById("addAssigneeBtn");
const assigneesList = document.getElementById("assigneesList");
const dependencyInput = document.getElementById("dependencyInput");
const addDependencyBtn = document.getElementById("addDependencyBtn");
const dependenciesList = document.getElementById("dependenciesList");
const dueDateInput = document.getElementById("dueDateInput");
const saveDueDateBtn = document.getElementById("saveDueDateBtn");
const dueDateDisplay = document.getElementById("dueDateDisplay");
const labelInput = document.getElementById("labelInput");
const colorInput = document.getElementById("colorInput");
const addLabelBtn = document.getElementById("addLabelBtn");
const labelsList = document.getElementById("labelsList");
const activityList = document.getElementById("activityList"); 



async function loadCard() {
  const snapshot = await get(cardRef);
  if (snapshot.exists()) {
    const data = snapshot.val();

    if (data.title) cardTitleEl.innerText = data.title;
    if (data.coverBase64) {
      coverImageEl.src = data.coverBase64;
      coverImageEl.style.display = "block";
    }
    if (data.description) {
      descriptionInput.value = data.description;
    }
    if (data.attachments) {
      renderAttachments(data.attachments);
    }
    if (data.comments) {
      renderComments(data.comments); 
    }
    if (data.dueDate) {
  dueDateInput.value = data.dueDate;
  checkOverdue(data.dueDate);
}
if (data.labels) {
  renderLabels(data.labels);
}
if (data.activityLog) {                    
  renderActivityLog(data.activityLog);     
}
  }
}
loadCard();


async function loadDependencies() {
  const snapshot = await get(cardRef);
  if (snapshot.exists()) {
    const data = snapshot.val();
    if (data.dependencies) renderDependencies(data.dependencies);
  }
}
loadDependencies();


saveTitleBtn.addEventListener("click", async () => {
  const newTitle = cardTitleEl.innerText.trim();
  if (!newTitle) return alert("Title cannot be empty!");
  await update(cardRef, { title: newTitle });
  await logActivity(`Title updated to "${newTitle}"`);
  alert("Title saved ✅");
});


saveCoverBtn.addEventListener("click", async () => {
  const file = coverInput.files[0];
  if (!file) return alert("Please select an image!");

  const reader = new FileReader();
  reader.onloadend = async () => {
    const base64String = reader.result;
    await update(cardRef, { coverBase64: base64String });
    coverImageEl.src = base64String;
    coverImageEl.style.display = "block";
    await logActivity("Cover image updated");
    alert("Cover image saved ✅");
  };
  reader.readAsDataURL(file);
});


saveDescriptionBtn.addEventListener("click", async () => {
  const newDesc = descriptionInput.value.trim();
  if (!newDesc) return alert("Description cannot be empty!");
  await update(cardRef, { description: newDesc });
  await logActivity("Description updated");
  alert("Description saved ✅");
});


uploadAttachmentBtn.addEventListener("click", async () => {
  const file = attachmentInput.files[0];
  if (!file) return alert("Please select a file!");

  const reader = new FileReader();
  reader.onloadend = async () => {
    const base64String = reader.result;

    const snapshot = await get(cardRef);
    let attachments = snapshot.exists() && snapshot.val().attachments ? snapshot.val().attachments : [];

    attachments.push({ name: file.name, base64: base64String });

    await update(cardRef, { attachments });
    renderAttachments(attachments);
    attachmentInput.value = "";
    await logActivity(`Attachment uploaded: ${file.name}`);
    alert("Attachment uploaded ✅ (Base64)");
  };
  reader.readAsDataURL(file);
});

sendCommentBtn.addEventListener("click", async () => {
  const text = commentInput.value.trim();
  if (!text) return alert("Comment cannot be empty!");

  const snapshot = await get(cardRef);
  let comments = snapshot.exists() && snapshot.val().comments ? snapshot.val().comments : [];

  comments.push({
    text,
    timestamp: Date.now()
  });

  await update(cardRef, { comments });
  await logActivity("New comment added");

  renderComments(comments);
  commentInput.value = "";
});

addChecklistBtn.addEventListener("click", async () => {
  const text = checklistInput.value.trim();
  if (!text) return alert("Item cannot be empty!");

  const snapshot = await get(cardRef);
  let checklist = snapshot.exists() && snapshot.val().checklist ? snapshot.val().checklist : [];

  checklist.push({ text, done: false });

  await update(cardRef, { checklist });
  await logActivity("Checklist updated");

  renderChecklist(checklist);
  checklistInput.value = "";
});
// ---------------- Add Assignee ----------------
addAssigneeBtn.addEventListener("click", async () => {
  const name = assigneeName.value.trim();
  const email = assigneeEmail.value.trim();

  if (!name || !email) return alert("Name and Email required!");

  const snapshot = await get(cardRef);
  let assignees = snapshot.exists() && snapshot.val().assignees ? snapshot.val().assignees : [];

  assignees.push({ name, email });

  await update(cardRef, { assignees });
  await logActivity(`Assignee added: ${name} (${email})`);
  renderAssignees(assignees);

  assigneeName.value = "";
  assigneeEmail.value = "";
});
// ✅ Add dependency
addDependencyBtn.addEventListener("click", async () => {
  const depId = dependencyInput.value.trim();
  if (!depId) return alert("Enter valid card ID!");

  const snapshot = await get(cardRef);
  let deps = snapshot.exists() && snapshot.val().dependencies ? snapshot.val().dependencies : [];

  if (deps.includes(depId)) return alert("Already added!");

  deps.push(depId);
  await update(cardRef, { dependencies: deps });
  await logActivity(`Dependency added: ${depId}`);
  renderDependencies(deps);
  dependencyInput.value = "";
});
// ---------------- Save Due Date ----------------
saveDueDateBtn.addEventListener("click", async () => {
  const selectedDate = dueDateInput.value;
  if (!selectedDate) return alert("Please select a date!");

  await update(cardRef, { dueDate: selectedDate });
  await logActivity(`Due date set to: ${selectedDate}`);
  checkOverdue(selectedDate);
  alert("Due date saved ✅");
});
// ---------------- Add Label ----------------
addLabelBtn.addEventListener("click", async () => {
  const name = labelInput.value.trim();
  const color = colorInput.value;

  if (!name) return alert("Label name cannot be empty!");

  const snapshot = await get(cardRef);
  let labels = snapshot.exists() && snapshot.val().labels ? snapshot.val().labels : [];

  labels.push({ name, color });

  await update(cardRef, { labels });
  await logActivity(`Label added: ${name} (${color})`);
  renderLabels(labels);

  labelInput.value = "";
});
// ---------- Activity Log: Save ----------
async function logActivity(message) {
  const snapshot = await get(cardRef);
  let logs = snapshot.exists() && snapshot.val().activityLog ? snapshot.val().activityLog : [];
  logs.push({ action: message, timestamp: Date.now() });
  await update(cardRef, { activityLog: logs });
  renderActivityLog(logs);
}
// ---------------- Render Attachments ----------------
function renderAttachments(attachments) {
  attachmentsList.innerHTML = "";
  attachments.forEach((att, index) => {
    const li = document.createElement("li");

    let preview = "";
    if (att.name.match(/\.(jpg|jpeg|png|gif)$/i)) {
      preview = `<img src="${att.base64}" alt="${att.name}" style="max-width:100px;display:block;">`;
    } else if (att.name.match(/\.(mp3|wav|ogg)$/i)) {
      preview = `<audio controls src="${att.base64}"></audio>`;
    } else {
      preview = `<a href="${att.base64}" download="${att.name}">${att.name}</a>`;
    }
    li.innerHTML = `
      ${preview}
      <span>${att.name}</span>
      <button data-index="${index}">❌ Delete</button>
    `;
    attachmentsList.appendChild(li);

    li.querySelector("button").addEventListener("click", async () => {
      const snapshot = await get(cardRef);
      let currentAttachments = snapshot.exists() && snapshot.val().attachments ? snapshot.val().attachments : [];
      const removed = currentAttachments[index]; 
      currentAttachments.splice(index, 1);
      await update(cardRef, { attachments: currentAttachments });
      await logActivity(`Attachment deleted: ${att.name}`);
      renderAttachments(currentAttachments);
      alert("Attachment deleted 🗑️");
    });
  });
}
function renderComments(comments) {
  commentsList.innerHTML = "";
  comments.forEach((c, index) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span>${highlightMentions(c.text)}</span>
      <button data-index="${index}" class="editBtn">✏️ Edit</button>
      <button data-index="${index}" class="deleteBtn">❌ Delete</button>
    `;
    commentsList.appendChild(li);

    // Delete
    li.querySelector(".deleteBtn").addEventListener("click", async () => {
      const snapshot = await get(cardRef);
      let currentComments = snapshot.exists() && snapshot.val().comments ? snapshot.val().comments : [];
      currentComments.splice(index, 1);
      await update(cardRef, { comments: currentComments });
      await logActivity("Comment deleted");

      renderComments(currentComments);
    });

    // Edit
    li.querySelector(".editBtn").addEventListener("click", async () => {
      const newText = prompt("Edit comment:", c.text);
      if (newText !== null && newText.trim() !== "") {
        const snapshot = await get(cardRef);
        let currentComments = snapshot.exists() && snapshot.val().comments ? snapshot.val().comments : [];
        currentComments[index].text = newText.trim();
        await update(cardRef, { comments: currentComments });
        await logActivity("Comment edited");

        renderComments(currentComments);
      }
    });
  });
}

// Highlight @mentions
function highlightMentions(text) {
  return text
    .replace(/(@\w+)/g, '<b style="color:blue;">$1</b>') 
    .replace(/(:\)|😊|😀|😂|❤️|👍)/g, '<span>$1</span>'); 
}
// ---------------- Render Checklist ----------------
function renderChecklist(checklist) {
  checklistEl.innerHTML = "";
  checklist.forEach((item, index) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <input type="checkbox" ${item.done ? "checked" : ""} data-index="${index}">
      <span style="${item.done ? 'text-decoration:line-through;color:gray;' : ''}">
        ${item.text}
      </span>
      <button class="deleteBtn" data-index="${index}">❌</button>
    `;
    checklistEl.appendChild(li);
// ✅ Toggle Done
    li.querySelector("input").addEventListener("change", async (e) => {
      const snapshot = await get(cardRef);
      let currentChecklist = snapshot.exists() && snapshot.val().checklist ? snapshot.val().checklist : [];
      currentChecklist[index].done = e.target.checked;
      await update(cardRef, { checklist: currentChecklist });
      await logActivity(`Checklist item marked ${e.target.checked ? "done ✅" : "undone ⏪"}`);
      
      renderChecklist(currentChecklist);
    });
        // 🗑️ Delete Item
    li.querySelector(".deleteBtn").addEventListener("click", async () => {
      const snapshot = await get(cardRef);
      let currentChecklist = snapshot.exists() && snapshot.val().checklist ? snapshot.val().checklist : [];
      currentChecklist.splice(index, 1);
      await update(cardRef, { checklist: currentChecklist });
      await logActivity("Checklist item deleted");
      renderChecklist(currentChecklist);
    });
  });

  updateProgress(checklist);
}
// ---------------- Progress Update ----------------
function updateProgress(checklist) {
  if (!checklist.length) {
    progressBar.value = 0;
    progressText.innerText = "0%";
    return;
  }
  const doneCount = checklist.filter(item => item.done).length;
  const percent = Math.round((doneCount / checklist.length) * 100);
  progressBar.value = percent;
  progressText.innerText = `${percent}%`;
}

// ---------------- Load Checklist on Page Load ----------------
async function loadChecklist() {
  const snapshot = await get(cardRef);
  if (snapshot.exists() && snapshot.val().checklist) {
    renderChecklist(snapshot.val().checklist);
  }
}
loadChecklist();
// ---------------- Render Assignees ----------------
function renderAssignees(assignees) {
  assigneesList.innerHTML = "";
  assignees.forEach((a, index) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span>👤 ${a.name} (${a.email})</span>
      <button data-index="${index}" class="removeBtn">❌</button>
    `;
    assigneesList.appendChild(li);

    // Delete assignee
    li.querySelector(".removeBtn").addEventListener("click", async () => {
      const snapshot = await get(cardRef);
      let currentAssignees = snapshot.exists() && snapshot.val().assignees ? snapshot.val().assignees : [];
      currentAssignees.splice(index, 1);
      await update(cardRef, { assignees: currentAssignees });
      await logActivity(`Assignee removed: ${currentAssignees[index].name}`);
      renderAssignees(currentAssignees);
    });
  });
}
// ---------------- Load Assignees on Start ----------------
async function loadAssignees() {
  const snapshot = await get(cardRef);
  if (snapshot.exists() && snapshot.val().assignees) {
    renderAssignees(snapshot.val().assignees);
  }
}
loadAssignees();
// ✅ Render dependencies with delete
function renderDependencies(deps) {
  dependenciesList.innerHTML = "";
  deps.forEach((depId, index) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span>🔗 Depends on: <b>${depId}</b></span>
      <button data-index="${index}" class="deleteDepBtn">❌ Remove</button>
    `;
    dependenciesList.appendChild(li);

    // Delete handler
    li.querySelector(".deleteDepBtn").addEventListener("click", async () => {
      const snapshot = await get(cardRef);
      let currentDeps = snapshot.exists() && snapshot.val().dependencies ? snapshot.val().dependencies : [];
      currentDeps.splice(index, 1);
      await update(cardRef, { dependencies: currentDeps });
      await logActivity(`Dependency removed: ${currentDeps[index]}`);
      renderDependencies(currentDeps);
    });
  });
}
function checkOverdue(dueDate) {
  const today = new Date();
  const due = new Date(dueDate);

  if (due < today.setHours(0, 0, 0, 0)) {
    dueDateDisplay.innerHTML = `📅 Due: ${dueDate} <span style="color:red;">(Overdue ❌)</span>`;
  } else {
    dueDateDisplay.innerHTML = `📅 Due: ${dueDate}`;
  }
}
// ---------------- Render Labels ----------------
function renderLabels(labels) {
  labelsList.innerHTML = "";
  labels.forEach((label, index) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span style="background:${label.color}; color:white; padding:4px 8px; border-radius:6px;">
        ${label.name}
      </span>
      <button data-index="${index}" class="editLabelBtn">✏️ Edit</button>
      <button data-index="${index}" class="deleteLabelBtn">❌ Delete</button>
    `;
    labelsList.appendChild(li);

    // Delete
    li.querySelector(".deleteLabelBtn").addEventListener("click", async () => {
      const snapshot = await get(cardRef);
      let currentLabels = snapshot.exists() && snapshot.val().labels ? snapshot.val().labels : [];
      currentLabels.splice(index, 1);
      await update(cardRef, { labels: currentLabels });
      await logActivity(`Label removed: ${currentLabels[index].name}`);
      renderLabels(currentLabels);
    });
    // Delete
    li.querySelector(".deleteLabelBtn").addEventListener("click", async () => {
      const snapshot = await get(cardRef);
      let currentLabels = snapshot.exists() && snapshot.val().labels ? snapshot.val().labels : [];
      currentLabels.splice(index, 1);
      await update(cardRef, { labels: currentLabels });
      await logActivity(`Label edited to: ${newName} (${newColor})`);
      renderLabels(currentLabels);
    });
// Edit
    li.querySelector(".editLabelBtn").addEventListener("click", async () => {
      const newName = prompt("Edit label name:", label.name);
      const newColor = prompt("Edit color (hex code):", label.color);
      if (newName && newColor) {
        const snapshot = await get(cardRef);
        let currentLabels = snapshot.exists() && snapshot.val().labels ? snapshot.val().labels : [];
        currentLabels[index] = { name: newName.trim(), color: newColor };
        await update(cardRef, { labels: currentLabels });
        renderLabels(currentLabels);
      }
    });
  });
}
// ---------- Activity Log: Render ----------
function renderActivityLog(logs) {
  activityList.innerHTML = "";
  logs.slice().reverse().forEach(log => {
    const li = document.createElement("li");
    const date = new Date(log.timestamp).toLocaleString();
    li.innerHTML = `📝 ${log.action} <small>(${date})</small>`;
    activityList.appendChild(li);
  });
}
const clearActivityBtn = document.getElementById("clearActivityBtn");

// ✅ Clear Activity Logs
clearActivityBtn.addEventListener("click", async () => {
  if (!confirm("Are you sure you want to clear all activity logs?")) return;

  await update(cardRef, { activityLog: [] }); 
  renderActivityLog([]); 
  alert("All activity logs cleared 🗑️");
});
// Save whole card
document.getElementById("saveCardBtn").addEventListener("click", async () => {
  let title = document.getElementById("cardTitle").innerText || "Untitled";
  let description = document.getElementById("descriptionInput").value || "";

  const cardData = {
    title,
    description,
    createdAt: Date.now()
  };

  if (urlParams.get("cardId")) {
    // 🔹 Edit mode → update existing
    await update(cardRef, cardData);
    await logActivity("Card updated ✏️");
    alert("Card updated successfully!");
  } else {
    // 🔹 New card → create
    await set(cardRef, cardData);
    await logActivity("Card created 🆕");
    alert("Card created successfully!");
  }

  // Redirect back to board
  window.location.href = `board.html?boardId=${boardId}`;
});
