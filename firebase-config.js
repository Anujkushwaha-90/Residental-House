// firebase-config.js - Firebase initialization for Real Google Authentication & Database

const firebaseConfig = {
  apiKey: "AIzaSyBhctihfxGgOlMMVQ_EdIm_YScM8bghnTg",
  authDomain: "house-722fc.firebaseapp.com",
  projectId: "house-722fc",
  storageBucket: "house-722fc.firebasestorage.app",
  messagingSenderId: "711730128579",
  appId: "1:711730128579:web:5429a3ca5bf486c2a1e476",
  measurementId: "G-HE92E1TVWF"
};

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-analytics.js";
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, query, where } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

export { app, auth, db, googleProvider, signInWithPopup, collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, query, where };
