// script.js
import { auth } from "./firebaseConfig.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

// ✅ Auth Page Logic
const authBtn = document.getElementById("authBtn");
const toggleForm = document.getElementById("toggleForm");
const formTitle = document.getElementById("form-title");
const toggleText = document.getElementById("toggleText");
const forgotPassword = document.getElementById("forgotPassword");
const googleLogin = document.getElementById("googleLogin");

let isLogin = true;

// 🔹 Toggle Login <-> Signup
if (toggleForm) {
  toggleForm.addEventListener("click", (e) => {
    e.preventDefault();
    isLogin = !isLogin;

    formTitle.textContent = isLogin ? "Login" : "Signup";
    authBtn.textContent = isLogin ? "Login" : "Signup";
    toggleText.innerHTML = isLogin
      ? `Don’t have an account? <a href="#" id="toggleForm">Signup</a>`
      : `Already have an account? <a href="#" id="toggleForm">Login</a>`;

    // re-bind toggleForm link
    const newToggle = document.getElementById("toggleForm");
    if (newToggle) {
      newToggle.addEventListener("click", (ev) => {
        ev.preventDefault();
        toggleForm.click();
      });
    }
  });
}

// 🔹 Login / Signup Button
if (authBtn) {
  authBtn.addEventListener("click", async () => {
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
        alert("✅ Login Successful");
        window.location.href = "dashboard.html";
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
        alert("✅ Signup Successful");
        window.location.href = "dashboard.html";
      }
    } catch (error) {
      alert("❌ " + error.message);
    }
  });
}

// 🔹 Forgot Password
if (forgotPassword) {
  forgotPassword.addEventListener("click", async (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value;
    if (!email) return alert("⚠️ Please enter your email first.");
    try {
      await sendPasswordResetEmail(auth, email);
      alert("📩 Password reset email sent!");
    } catch (error) {
      alert("❌ " + error.message);
    }
  });
}

// 🔹 Google Login
if (googleLogin) {
  googleLogin.addEventListener("click", async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      alert("✅ Google Login Successful");
      window.location.href = "dashboard.html";
    } catch (error) {
      alert("❌ " + error.message);
    }
  });
}
