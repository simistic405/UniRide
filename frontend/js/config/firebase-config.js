// frontend/js/config/firebase-config.js
// UniRide - Firebase Client Configuration Template
// Replace placeholders below with your actual Firebase Project credentials from the Firebase Console:
// https://console.firebase.google.com/ -> Project Settings -> General -> Your apps -> Web app

const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY_HERE",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  databaseURL: "https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_FIREBASE_APP_ID"
};

// Auto-detect whether custom credentials have been supplied
const isFirebaseConfigured = () => {
  return (
    firebaseConfig.apiKey &&
    !firebaseConfig.apiKey.includes("YOUR_FIREBASE_API_KEY") &&
    firebaseConfig.projectId &&
    !firebaseConfig.projectId.includes("YOUR_PROJECT_ID")
  );
};

// Export configuration and initialization helper
export { firebaseConfig, isFirebaseConfigured };
