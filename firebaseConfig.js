// firebaseConfig.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyDp2FwaYQJsByl8pq0daRQEqb9OWxMFWzg",
  authDomain: "task-app-ab971.firebaseapp.com",
  databaseURL: "https://task-app-ab971-default-rtdb.firebaseio.com",
  projectId: "task-app-ab971",
  storageBucket: "task-app-ab971.appspot.com", 
  messagingSenderId: "535561378576",
  appId: "1:535561378576:web:5c4559f3aaf457f113a395"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getDatabase(app);
export const storage = getStorage(app);