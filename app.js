// =====================
// FIREBASE SETUP
// =====================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getDatabase,
  ref, push, onValue, onChildAdded, serverTimestamp,
  set, remove, onDisconnect, get
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyAvhvY_RxwpFG2Fgt0bMxsbJtiHPpIyHko",
  authDomain: "chat-bf7e7.firebaseapp.com",
  databaseURL: "https://chat-bf7e7-default-rtdb.firebaseio.com",
  projectId: "chat-bf7e7",
  storageBucket: "chat-bf7e7.firebasestorage.app",
  messagingSenderId: "776422492667",
  appId: "1:776422492767:web:a1413efcba29e808cc235e"
};

const app  = initializeApp(firebaseConfig);
const db   = getDatabase(app);

// =====================
// EMOJIS
// =====================
const EMOJIS = [
  "😊","😂","🤣","❤️","😍","🥰","😘","😭","😅","😆",
  "🙏","👍","🔥","💯","✨","🎉","🤔","😮","😢","😡",
  "👏","💪","🤝","🙌","🤦","🤷","😴","🥳","😎","🤩",
  "🍕","🎂","🎵","🚀","💡","🌟","💎","🎯","🏆","⚡",
  "😜","🥺","😇","🤗","😏","😒","😌","😋","🤫","🤭"
];

// =====================
// STATE
// =====================
let userName   = "";
let userId     = "";
let typingTimer = null;
let isTyping   = false;
let presenceRef = null;
let typingRef   = null;
let lastDate   = "";
let renderedMsgIds = new Set();

// Color palette for user pills / names
const USER_COLORS = [
  { bg: "rgba(167,139,250,0.15)", border: "rgba(167,139,250,0.3)", text: "#a78bfa" },
  { bg: "rgba(52,211,153,0.12)",  border: "rgba(52,211,153,0.25)",  text: "#34d399" },
  { bg: "rgba(251,191,36,0.12)",  border: "rgba(251,191,36,0.25)",  text: "#fbbf24" },
  { bg: "rgba(248,113,113,0.12)", border: "rgba(248,113,113,0.25)", text: "#f87171" },
  { bg: "rgba(96,165,250,0.12)",  border: "rgba(96,165,250,0.25)",  text: "#60a5fa" },
  { bg: "rgba(244,114,182,0.12)", border: "rgba(244,114,182,0.25)", text: "#f472b6" },
];

function colorForUser(name) {
  let hash = 0;
  for (let c of name) hash = (hash * 31 + c.charCodeAt(0)) & 0xffff;
  return USER_COLORS[hash % USER_COLORS.length];
}

// =====================
// DOM REFS
// =====================
const joinScreen   = document.getElementById("join-screen");
const chatScreen   = document.getElementById("chat-screen");
const nameInput    = document.getElementById("name-input");
const joinBtn      = document.getElementById("join-btn");
const msgInput     = document.getElementById("message-input");
const sendBtn      = document.getElementById("send-btn");
const msgList      = document.getElementById("messages-list");
const scrollAnchor = document.getElementById("scroll-anchor");
const typingIndicator = document.getElementById("typing-indicator");
const typingText   = document.getElementById("typing-text");
const onlineCount  = document.getElementById("online-count");
const usersBar     = document.getElementById("users-bar");
const myNameBadge  = document.getElementById("my-name-badge");
const leaveBtn     = document.getElementById("leave-btn");
const emojiBtn     = document.getElementById("emoji-btn");
const emojiPicker  = document.getElementById("emoji-picker");

// =====================
// BUILD EMOJI PICKER
// =====================
EMOJIS.forEach(e => {
  const btn = document.createElement("button");
  btn.className = "emoji-item";
  btn.textContent = e;
  btn.onclick = () => {
    msgInput.value += e;
    msgInput.focus();
    emojiPicker.classList.add("hidden");
    autoResize();
  };
  emojiPicker.appendChild(btn);
});

emojiBtn.onclick = (ev) => {
  ev.stopPropagation();
  emojiPicker.classList.toggle("hidden");
};
document.addEventListener("click", () => emojiPicker.classList.add("hidden"));
emojiPicker.addEventListener("click", e => e.stopPropagation());

// =====================
// JOIN
// =====================
joinBtn.addEventListener("click", doJoin);
nameInput.addEventListener("keydown", e => { if (e.key === "Enter") doJoin(); });
nameInput.focus();

function doJoin() {
  const name = nameInput.value.trim();
  if (!name) { nameInput.focus(); shakeInput(); return; }
  userName = name;
  userId   = `user_${Date.now()}_${Math.random().toString(36).slice(2,7)}`;
  joinScreen.classList.add("hidden");
  chatScreen.classList.remove("hidden");
  chatScreen.style.display = "flex";
  myNameBadge.textContent = "👤 " + userName;
  initPresence();
  loadMessages();
  listenTyping();
  msgInput.focus();
}

function shakeInput() {
  nameInput.style.animation = "none";
  nameInput.offsetHeight;
  nameInput.style.animation = "shake 0.4s ease";
  if (!document.getElementById("shakeStyle")) {
    const s = document.createElement("style");
    s.id = "shakeStyle";
    s.textContent = `@keyframes shake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}`;
    document.head.appendChild(s);
  }
}

// =====================
// PRESENCE
// =====================
function initPresence() {
  presenceRef = ref(db, `presence/${userId}`);
  set(presenceRef, { name: userName, joinedAt: serverTimestamp() });
  onDisconnect(presenceRef).remove();

  // Track all online users
  onValue(ref(db, "presence"), snap => {
    const users = [];
    snap.forEach(child => users.push(child.val().name));
    updateOnlineUI(users);
  });

  // On page hide/unload
  window.addEventListener("beforeunload", cleanup);
  window.addEventListener("visibilitychange", () => {
    if (document.hidden) cleanup();
  });
}

function updateOnlineUI(users) {
  onlineCount.textContent = `${users.length} online`;
  usersBar.innerHTML = "";
  users.forEach(name => {
    const col = colorForUser(name);
    const pill = document.createElement("div");
    pill.className = "user-pill";
    pill.style.cssText = `background:${col.bg};border:1px solid ${col.border};color:${col.text}`;
    pill.innerHTML = `<span class="user-dot" style="background:${col.text}"></span>${escapeHtml(name)}`;
    usersBar.appendChild(pill);
  });
}

// =====================
// MESSAGES
// =====================
function loadMessages() {
  const msgsRef = ref(db, "messages");
  onChildAdded(msgsRef, snap => {
    const id  = snap.key;
    if (renderedMsgIds.has(id)) return;
    renderedMsgIds.add(id);
    const msg = snap.val();
    renderMessage(id, msg);
    scrollToBottom();
  });
}

function renderMessage(id, msg) {
  if (msg.type === "system") {
    const div = document.createElement("div");
    div.className = "msg-wrapper system";
    div.innerHTML = `<span class="system-msg">${escapeHtml(msg.text)}</span>`;
    msgList.appendChild(div);
    return;
  }

  const mine = msg.sender === userName;
  const col  = colorForUser(msg.sender);
  const ts   = formatTime(msg.timestamp);
  const date = formatDate(msg.timestamp);

  // Date divider
  if (date && date !== lastDate) {
    lastDate = date;
    const div = document.createElement("div");
    div.className = "date-divider";
    div.innerHTML = `<span>${date}</span>`;
    msgList.appendChild(div);
  }

  // Check if previous message was from same sender (group bubbles)
  const prev = msgList.lastElementChild;
  const sameSender = prev && prev.dataset.sender === msg.sender && !prev.classList.contains("system");

  const wrapper = document.createElement("div");
  wrapper.className = `msg-wrapper ${mine ? "mine" : "other"}`;
  wrapper.dataset.sender = msg.sender;

  if (!sameSender) {
    const nameEl = document.createElement("div");
    nameEl.className = "msg-name";
    nameEl.style.color = mine ? "#a78bfa" : col.text;
    nameEl.textContent = mine ? "You" : msg.sender;
    wrapper.appendChild(nameEl);
  }

  const bubble = document.createElement("div");
  bubble.className = "msg-bubble";
  bubble.innerHTML = formatEmoji(escapeHtml(msg.text));

  const timeEl = document.createElement("div");
  timeEl.className = "msg-time";
  timeEl.textContent = ts;

  wrapper.appendChild(bubble);
  wrapper.appendChild(timeEl);
  msgList.appendChild(wrapper);
}

// =====================
// SEND MESSAGE
// =====================
async function sendMessage() {
  const text = msgInput.value.trim();
  if (!text) return;
  msgInput.value = "";
  autoResize();
  clearTyping();

  await push(ref(db, "messages"), {
    sender: userName,
    text,
    timestamp: Date.now(),
    type: "chat"
  });
}

sendBtn.addEventListener("click", sendMessage);
msgInput.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

// =====================
// TYPING INDICATOR
// =====================
function listenTyping() {
  typingRef = ref(db, `typing/${userId}`);
  onDisconnect(typingRef).remove();

  // Listen to all typing
  onValue(ref(db, "typing"), snap => {
    const typers = [];
    snap.forEach(child => {
      const d = child.val();
      if (d.name !== userName && Date.now() - d.ts < 4000) typers.push(d.name);
    });
    if (typers.length > 0) {
      typingText.textContent = typers.join(", ") + (typers.length === 1 ? " is" : " are") + " typing";
      typingIndicator.classList.remove("hidden");
    } else {
      typingIndicator.classList.add("hidden");
    }
    scrollToBottom();
  });
}

msgInput.addEventListener("input", () => {
  autoResize();
  if (!isTyping) {
    isTyping = true;
    set(typingRef, { name: userName, ts: Date.now() });
  }
  clearTimeout(typingTimer);
  typingTimer = setTimeout(clearTyping, 2500);
});

function clearTyping() {
  isTyping = false;
  clearTimeout(typingTimer);
  if (typingRef) remove(typingRef);
}

// =====================
// LEAVE
// =====================
leaveBtn.addEventListener("click", () => {
  cleanup();
  chatScreen.classList.add("hidden");
  chatScreen.style.display = "none";
  joinScreen.classList.remove("hidden");
  nameInput.value = "";
  nameInput.focus();
  msgList.innerHTML = "";
  renderedMsgIds.clear();
  lastDate = "";
});

function cleanup() {
  clearTyping();
  if (presenceRef) remove(presenceRef);
}

// =====================
// SCROLL
// =====================
function scrollToBottom() {
  setTimeout(() => scrollAnchor.scrollIntoView({ behavior: "smooth" }), 50);
}

// =====================
// AUTO RESIZE TEXTAREA
// =====================
function autoResize() {
  msgInput.style.height = "auto";
  msgInput.style.height = Math.min(msgInput.scrollHeight, 120) + "px";
}

// =====================
// HELPERS
// =====================
function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatEmoji(text) {
  // Unescape emoji codepoints so they render visually
  return text; // Already HTML-escaped; emojis pass through fine
}

function formatTime(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatDate(ts) {
  if (!ts) return "";
  const d   = new Date(ts);
  const now = new Date();
  const diff = Math.floor((now - d) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}
