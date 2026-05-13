/* eslint-disable no-undef */
importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyDGMdxGMjSUznnmWA7D54qUSR5nnSMZYm8",
  authDomain: "aiodialer.firebaseapp.com",
  databaseURL: "https://aiodialer-default-rtdb.firebaseio.com",
  projectId: "aiodialer",
  storageBucket: "aiodialer.firebasestorage.app",
  messagingSenderId: "697103844003",
  appId: "1:697103844003:web:31e7e31f35eadc0add7516",
  measurementId: "G-1DXZQXBR44"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log("📩 BG message received", payload);

  const title = payload.data?.title || "New Message";
  const body = payload.data?.body || "";

  self.registration.showNotification(title, {
    body,
    icon: "/logo192.png",
    data: payload.data,
  });
});

