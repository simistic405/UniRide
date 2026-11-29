// backend/config/firebase-admin.js
// Firebase Admin SDK Initialization Template for UniRide Backend

const fs = require('fs');
const path = require('path');

let admin = null;
let firestoreDb = null;
let rtdb = null;
let isFirebaseAdminActive = false;

// Path to your downloaded serviceAccountKey.json
const SERVICE_ACCOUNT_PATH = path.join(__dirname, 'serviceAccountKey.json');

try {
  if (fs.existsSync(SERVICE_ACCOUNT_PATH)) {
    const serviceAccount = require(SERVICE_ACCOUNT_PATH);
    admin = require('firebase-admin');

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      databaseURL: `https://${serviceAccount.project_id}-default-rtdb.firebaseio.com`,
      storageBucket: `${serviceAccount.project_id}.appspot.com`
    });

    firestoreDb = admin.firestore();
    rtdb = admin.database();
    isFirebaseAdminActive = true;
    console.log('[Firebase Admin] Connected to Firebase Firestore & RTDB successfully.');
  } else {
    console.log('[Firebase Admin] serviceAccountKey.json not detected. Operating seamlessly with high-speed built-in persistence engine.');
  }
} catch (error) {
  console.warn('[Firebase Admin] Initialization skipped or error:', error.message);
}

module.exports = {
  admin,
  firestoreDb,
  rtdb,
  isFirebaseAdminActive
};
