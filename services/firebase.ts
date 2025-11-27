
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
// For security, in a real production app, these should be in environment variables
const firebaseConfig = {
  apiKey: "AIzaSyCcUpoIa7tidCa8n51Kh-iCBiLkAFrHVlA",
  authDomain: "estoque-violeta.firebaseapp.com",
  projectId: "estoque-violeta",
  storageBucket: "estoque-violeta.firebasestorage.app",
  messagingSenderId: "918554715735",
  appId: "1:918554715735:web:d9d70fcdbaab6e89dba512",
  measurementId: "G-80ZJMRJ13C"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Cloud Firestore and get a reference to the service
const db = getFirestore(app);

export { db };
