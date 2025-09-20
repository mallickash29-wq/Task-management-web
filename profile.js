import { auth, db, storage } from "./firebaseConfig.js";
import { ref, get, child, set } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";
import { getDownloadURL, ref as sRef, uploadBytes } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";
import { updateProfile, updateEmail } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

// Elements
const userNameInput = document.getElementById("userNameInput");
const userEmailInput = document.getElementById("userEmailInput");
const profilePic = document.getElementById("profilePic");
const profilePicInput = document.getElementById("profilePicInput");
const saveBtn = document.getElementById("saveProfile");

// Task stat elements
const totalTasksEl = document.getElementById("totalTasks");
const completedTasksEl = document.getElementById("completedTasks");
const pendingTasksEl = document.getElementById("pendingTasks");
const taskStatusEl = document.getElementById("taskStatus");

let currentUser = null;

// Listen for auth state
auth.onAuthStateChanged(async (user) => {
  if (user) {
    currentUser = user;

    // Show existing profile
    userNameInput.value = user.displayName || "";
    userEmailInput.value = user.email || "";

    // Profile pic from storage
    try {
      const profilePicRef = sRef(storage, `profilePics/${user.uid}.jpg`);
      const url = await getDownloadURL(profilePicRef);
      profilePic.src = url;
    } catch (e) {
      console.log("No profile pic yet.");
    }

    // Fetch tasks
    await loadTasks(user.uid);
  } else {
    alert("Please log in to view profile");
  }
});

// Save profile updates
saveBtn.addEventListener("click", async () => {
  if (!currentUser) return;

  const newName = userNameInput.value.trim();

  try {
    // Update displayName in Firebase Auth
    await updateProfile(currentUser, { displayName: newName });

    // Save profile data in Realtime DB
    await set(ref(db, "users/" + currentUser.uid), {
      name: newName,
      email: currentUser.email
    });

    // If new profile pic uploaded
    if (profilePicInput.files.length > 0) {
      const file = profilePicInput.files[0];
      const storageRef = sRef(storage, `profilePics/${currentUser.uid}.jpg`);
      await uploadBytes(storageRef, file);

      const url = await getDownloadURL(storageRef);
      profilePic.src = url;
    }

    alert("Profile updated successfully!");
  } catch (err) {
    console.error("Error updating profile:", err);
    alert("Failed to update profile.");
  }
});

// Load tasks stats
async function loadTasks(uid) {
  const dbRef = ref(db);
  const snapshot = await get(child(dbRef, `tasks/${uid}`));
  if (snapshot.exists()) {
    const tasks = snapshot.val();
    const total = Object.keys(tasks).length;
    const completed = Object.values(tasks).filter(t => t.status === "completed").length;
    const pending = total - completed;

    totalTasksEl.textContent = total;
    completedTasksEl.textContent = completed;
    pendingTasksEl.textContent = pending;
    taskStatusEl.textContent = pending > 0 ? "In Progress" : "All Completed 🎉";
  } else {
    totalTasksEl.textContent = "0";
    completedTasksEl.textContent = "0";
    pendingTasksEl.textContent = "0";
    taskStatusEl.textContent = "No Tasks Yet";
  }
}