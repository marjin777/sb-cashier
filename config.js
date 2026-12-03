// Firebase web config: paste the values from Firebase console > Project settings > Your apps > Web app.
// These values are public by design; the data is protected by firestore.rules.
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyDCaPkx871-6Q4FOY2wN79hiYCc6WmWa8o",
  authDomain: "sb-cashier.firebaseapp.com",
  projectId: "sb-cashier",
  storageBucket: "sb-cashier.firebasestorage.app",
  messagingSenderId: "1073568494887",
  appId: "1:1073568494887:web:55e1a59b0deef183e26502"
};

// Only these mobile numbers can open the cashier. Keep this list the same as in firestore.rules.
// Each number signs in with a password; the first time, its owner sets the password.
window.ALLOWED_PHONES = ['01099712351', '01113288951'];

// These Google accounts can also sign in with the Google button.
window.ALLOWED_EMAILS = ['raafattaha34@gmail.com', 'marjinagency@gmail.com'];
