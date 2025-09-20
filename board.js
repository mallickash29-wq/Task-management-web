// board.js
import { db } from "./firebaseConfig.js";
import { ref, onValue, remove, set, update, get, onDisconnect } 
  from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";
  import { auth } from "./firebaseConfig.js";
import { push } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";
const urlParams = new URLSearchParams(window.location.search);
const boardId = urlParams.get("boardId");

let isNewBoard = false;
if (!boardId) {
  console.log("New Board creation mode ✅");
  isNewBoard = true;
}

// Firebase reference
const boardRef = ref(db, `boards/${boardId}`);
const cardsRef = ref(db, `boards/${boardId}/cards`);
const cardContainer = document.getElementById("cardsContainer");

onValue(cardsRef, (snapshot) => {
  cardContainer.innerHTML = "";
  snapshot.forEach((childSnapshot) => {
    const card = childSnapshot.val();
    const cardId = childSnapshot.key;

    let div = document.createElement("div");
    div.className = "card";

    div.innerHTML = `
  <h3>${card.title}</h3>
  <p>${card.description || ""}</p>
  <button class="open-btn">Open</button>
  <button class="delete-btn">Delete</button>
`;


    // Open card
    div.querySelector(".open-btn").addEventListener("click", () => {
  showCardPreview(card, cardId);
});
    // Delete card
    div.querySelector(".delete-btn").addEventListener("click", () => {
      if (confirm("Are you sure you want to delete this card?")) {
        remove(ref(db, `boards/${boardId}/cards/${cardId}`));
      }
    });

    cardContainer.appendChild(div);
  });
});

const membersRef = ref(db, `boards/${boardId}/members`);
const onlineUsersRef = ref(db, `boards/${boardId}/onlineUsers`);
// DOM elements
const boardTitleInput = document.getElementById("boardTitle");
const saveTitleBtn = document.getElementById("saveTitleBtn");
const bgColorPicker = document.getElementById("bgColorPicker");
const saveBgBtn = document.getElementById("saveBgBtn");

const inviteEmailInput = document.getElementById("inviteEmail");
const inviteBtn = document.getElementById("inviteBtn");
const membersList = document.getElementById("membersList");
const onlineUsersDiv = document.getElementById("onlineUsers");

const currentUser = {
  id: "user_" + Math.floor(Math.random() * 10000),
  name: "Guest",
  avatar: "https://ui-avatars.com/api/?name=Guest&background=random"
};

// Add user to online list
const userRef = ref(db, `boards/${boardId}/onlineUsers/${currentUser.id}`);
set(userRef, { name: currentUser.name, avatar: currentUser.avatar });
// Remove user when tab closes/disconnect
onDisconnect(userRef).remove();
onValue(onlineUsersRef, (snapshot) => {
  onlineUsersDiv.innerHTML = "";
  const users = snapshot.val();
  if (!users) return;

  Object.values(users).forEach(user => {
    const img = document.createElement("img");
    img.src = user.avatar;
    img.title = user.name;
    img.style.width = "32px";
    img.style.height = "32px";
    img.style.borderRadius = "50%";
    img.style.objectFit = "cover";
    onlineUsersDiv.appendChild(img);
  });
});

// 🔹 Realtime listener (board title + background)
onValue(boardRef, (snapshot) => {
  const data = snapshot.val();
  if (!data) return;

  if (data.title) boardTitleInput.value = data.title;
  if (data.background) {
    document.body.style.backgroundColor = data.background;
    bgColorPicker.value = data.background;
  }
});

// 🔹 Save board title
saveTitleBtn.addEventListener("click", () => {
  const newTitle = boardTitleInput.value.trim();
  if (newTitle) {
    update(boardRef, { title: newTitle });
    alert("Board title saved ✅");
  }
});

// 🔹 Save background color
saveBgBtn.addEventListener("click", () => {
  const newColor = bgColorPicker.value;
  update(boardRef, { background: newColor });
  alert("Background updated 🎨");
});

// ===== 🔍 Realtime Card Search =====
const searchInput = document.getElementById("searchInput");

searchInput.addEventListener("input", () => {
  const query = searchInput.value.toLowerCase().trim();

  document.querySelectorAll("#cardsContainer .card").forEach(el => {
    if (query === "" || el.textContent.toLowerCase().includes(query)) {
      el.style.display = "block";   
    } else {
      el.style.display = "none";    
    }
  });
});

// 🔹 Invite user
inviteBtn.addEventListener("click", () => {
  const email = inviteEmailInput.value.trim();
  if (!email) {
    alert("Please enter an email ❌");
    return;
  }

  const newMemberRef = ref(db, `boards/${boardId}/members/${Date.now()}`);
  set(newMemberRef, { email });
  alert(`✅ Invite sent to ${email}`);
  inviteEmailInput.value = "";
});
// 🔹 Realtime members list
onValue(membersRef, (snapshot) => {
  membersList.innerHTML = "";
  const members = snapshot.val();
  if (!members) return;

  Object.values(members).forEach(member => {
    const li = document.createElement("li");
    li.textContent = member.email;
    membersList.appendChild(li);
  });
});
// 🔹 Voice Chat Setup
const startVoiceBtn = document.getElementById("startVoiceBtn");
const endVoiceBtn = document.getElementById("endVoiceBtn");
const remoteAudio = document.getElementById("remoteAudio");

let localStream;
let peerConnection;
const rtcConfig = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };

startVoiceBtn.addEventListener("click", async () => {
  localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  peerConnection = new RTCPeerConnection(rtcConfig);

  localStream.getTracks().forEach(track => peerConnection.addTrack(track, localStream));

  peerConnection.ontrack = (event) => {
    remoteAudio.srcObject = event.streams[0];
  };

  peerConnection.onicecandidate = (event) => {
    if (event.candidate) {
      update(ref(db, `boards/${boardId}/voiceChat/candidates`), {
        [currentUser.id]: JSON.stringify(event.candidate)
      });
    }
  };

  const offer = await peerConnection.createOffer();
  await peerConnection.setLocalDescription(offer);

  update(ref(db, `boards/${boardId}/voiceChat`), {
  offer: JSON.stringify(offer)
});
});

onValue(ref(db, `boards/${boardId}/voiceChat`), async (snapshot) => {
  const data = snapshot.val();
  if (!data) return;

  if (data.offer && !peerConnection?.currentRemoteDescription) {
    const offer = JSON.parse(data.offer);
    peerConnection = new RTCPeerConnection(rtcConfig);

    localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    localStream.getTracks().forEach(track => peerConnection.addTrack(track, localStream));

    peerConnection.ontrack = (event) => {
      remoteAudio.srcObject = event.streams[0];
    };

    await peerConnection.setRemoteDescription(offer);
    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);

    update(ref(db, `boards/${boardId}/voiceChat`), {
      answer: JSON.stringify(answer)
    });
  }

  if (data.answer && peerConnection && !peerConnection.currentRemoteDescription) {
    const answer = JSON.parse(data.answer);
    await peerConnection.setRemoteDescription(answer);
  }
});

endVoiceBtn.addEventListener("click", () => {
  if (localStream) localStream.getTracks().forEach(track => track.stop());
  if (peerConnection) peerConnection.close();
  peerConnection = null;
  alert("Voice chat ended ❌");
});
// 🔹 Add Card Button (redirect to card.html)
const addCardBtn = document.getElementById("addCardBtn");
if (addCardBtn) {
  addCardBtn.addEventListener("click", () => {
  window.location.href = `card.html?boardId=${boardId}`;
});

}
const saveBoardBtn = document.getElementById("saveBoardBtn");

saveBoardBtn.addEventListener("click", async () => {
  const user = auth.currentUser;
  if (!user) {
    alert("Please login first!");
    return;
  }

  
  const boardData = {
    title: document.getElementById("boardTitle").value,
    background: document.body.style.backgroundColor || "#ffffff",
    cards: [],
    createdAt: new Date().toISOString()
  };

  
  document.querySelectorAll(".card").forEach(card => {
    boardData.cards.push({
      title: card.querySelector("h3").innerText,
      description: card.querySelector("p").innerText
    });
  });

  try {
    if (isNewBoard) {
      
      const newBoardRef = push(ref(db, `users/${user.uid}/boards`));
      await set(newBoardRef, boardData);
    } else {
      
      const boardRef = ref(db, `users/${user.uid}/boards/${boardId}`);
      await update(boardRef, boardData);
    }

    alert("✅ Board saved successfully!");
    window.location.href = "dashboard.html";
  } catch (err) {
    console.error(err);
    alert("❌ Error saving board!");
  }
});


function showCardPreview(card, cardId) {
  const preview = document.getElementById("cardPreview");
  preview.style.display = "block";

  // Fill data
  document.getElementById("previewTitle").innerText = card.title || "Untitled";

  if (card.coverBase64) {
    const img = document.getElementById("previewCover");
    img.src = card.coverBase64;
    img.style.display = "block";
  } else {
    document.getElementById("previewCover").style.display = "none";
  }

  document.getElementById("previewDescription").innerText =
    card.description || "No description";

  document.getElementById("previewDueDate").innerText =
    card.dueDate ? `📅 ${card.dueDate}` : "No due date";

  if (card.labels) {
    document.getElementById("previewLabels").innerHTML = card.labels
      .map(
        l =>
          `<span style="background:${l.color};color:white;padding:4px 6px;border-radius:5px;margin-right:4px;">${l.name}</span>`
      )
      .join("");
  }
    // ✅ Attachments
  const attachmentsDiv = document.getElementById("previewAttachments");
  attachmentsDiv.innerHTML = "";
  if (card.attachments && card.attachments.length > 0) {
    card.attachments.forEach(att => {
      const link = document.createElement("a");
      link.href = att.url;
      link.textContent = att.name || "Attachment";
      link.target = "_blank";
      attachmentsDiv.appendChild(link);
      attachmentsDiv.appendChild(document.createElement("br"));
    });
  } else {
    attachmentsDiv.innerHTML = "<p>No attachments</p>";
  }

  // ✅ Comments
  const commentsDiv = document.getElementById("previewComments");
  commentsDiv.innerHTML = "";
  if (card.comments && card.comments.length > 0) {
    card.comments.forEach(c => {
      const p = document.createElement("p");
      p.textContent = `💬 ${c.text} — ${c.author || "Anonymous"}`;
      commentsDiv.appendChild(p);
    });
  } else {
    commentsDiv.innerHTML = "<p>No comments</p>";
  }

  // ✅ Checklist
  const checklistDiv = document.getElementById("previewChecklist");
  checklistDiv.innerHTML = "";
  if (card.checklist && card.checklist.length > 0) {
    card.checklist.forEach(item => {
      const li = document.createElement("li");
      li.textContent = `${item.checked ? "✅" : "⬜"} ${item.text}`;
      checklistDiv.appendChild(li);
    });
  } else {
    checklistDiv.innerHTML = "<p>No checklist items</p>";
  }

  // ✅ Assignee
  const assigneeDiv = document.getElementById("previewAssignee");
  assigneeDiv.innerHTML = card.assignee
    ? `<p>👤 ${card.assignee}</p>`
    : "<p>No assignee</p>";

  // ✅ Dependencies
  const depsDiv = document.getElementById("previewDependencies");
  depsDiv.innerHTML = "";
  if (card.dependencies && card.dependencies.length > 0) {
    card.dependencies.forEach(dep => {
      const p = document.createElement("p");
      p.textContent = `🔗 Depends on: ${dep}`;
      depsDiv.appendChild(p);
    });
  } else {
    depsDiv.innerHTML = "<p>No dependencies</p>";
  }


  // Hide board
  document.querySelector(".main-container").style.display = "none";

  // Back button
  document.getElementById("closePreview")
  .addEventListener("click", () => {
    preview.style.display = "none";
    document.querySelector(".main-container").style.display = "flex";
  });

  // ✅ Edit button handler 
  const editBtn = document.getElementById("editCardBtn");
  if (editBtn) {
    editBtn.onclick = () => {
      window.location.href = `card.html?boardId=${boardId}&cardId=${cardId}`;
    };
  }
}
