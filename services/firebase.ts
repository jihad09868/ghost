import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore, collection, addDoc, onSnapshot, query, orderBy, limit, serverTimestamp, deleteDoc, getDocs, Timestamp, where, doc, setDoc } from "firebase/firestore";
import { getAuth, signInAnonymously, onAuthStateChanged, User, deleteUser, signOut } from "firebase/auth";
import { GoogleGenAI } from "@google/genai";

const firebaseConfig = {
  apiKey: "AIzaSyBF-lhZUCGxW4TqIIlOW2ndMBDQMIZQTUw",
  authDomain: "x-community-baba9.firebaseapp.com",
  projectId: "x-community-baba9",
  storageBucket: "x-community-baba9.firebasestorage.app",
  messagingSenderId: "654488327534",
  appId: "1:654488327534:web:01e382e00cb55d9f181d7f",
  measurementId: "G-6QEGDR1MSC"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);
const auth = getAuth(app);

// Initialize Gemini AI
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Collection References
const MESSAGES_COLLECTION = 'ghost_messages';
const USERS_COLLECTION = 'ghost_users';
const MAX_MESSAGES_LIMIT = 50;
const PRESENCE_TIMEOUT_MS = 120000; // 2 minutes

export interface Message {
  id: string;
  text: string;
  uid: string;
  username: string;
  createdAt: Timestamp;
  system?: boolean;
}

export interface OnlineUser {
  uid: string;
  username: string;
  status: 'online' | 'offline';
  lastActive?: number;
}

export const signIn = async () => {
  try {
    const userCredential = await signInAnonymously(auth);
    return userCredential.user;
  } catch (error) {
    console.error("Anon auth failed", error);
    return null;
  }
};

export const logoutUser = async () => {
  try {
    await signOut(auth);
    return true;
  } catch (error) {
    console.error("Sign out failed", error);
    return false;
  }
};

export const monitorAuthState = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};

// --- PRESENCE SYSTEM (FIRESTORE) ---
// Using Firestore heartbeat since RTDB is unavailable

let presenceInterval: any = null;

export const setupPresence = (uid: string, username: string) => {
  if (!uid) return;

  const userRef = doc(db, USERS_COLLECTION, uid);
  
  // Set online initially
  setDoc(userRef, {
      uid,
      username,
      status: 'online',
      lastActive: serverTimestamp()
  }, { merge: true }).catch(err => console.error("Presence init error:", err));

  // Clear existing interval if any
  if (presenceInterval) clearInterval(presenceInterval);

  // Heartbeat every 60s
  presenceInterval = setInterval(() => {
      setDoc(userRef, {
          lastActive: serverTimestamp()
      }, { merge: true }).catch(err => console.error("Heartbeat error:", err));
  }, 60000);
};

// Explicit cleanup function
export const cleanupSession = async (uid: string) => {
  if (presenceInterval) {
      clearInterval(presenceInterval);
      presenceInterval = null;
  }
  if (!uid) return;
  try {
    // Remove from Firestore
    await deleteDoc(doc(db, USERS_COLLECTION, uid));
    
    // Note: We do NOT delete the Auth User here anymore to allow persistence.
    // The account is only deleted if you implement a specific "Delete Account" button,
    // or we rely on Firebase Auth to persist the anonymous session.
  } catch (e) {
    console.error("Cleanup error:", e);
  }
};

// Updated Listener: Listens to Firestore with local filtering
export const subscribeToOnlineUsers = (callback: (users: OnlineUser[]) => void) => {
  const q = query(collection(db, USERS_COLLECTION));

  return onSnapshot(q, (snapshot) => {
    const users: OnlineUser[] = [];
    const now = Date.now();
    
    snapshot.forEach((doc) => {
      const data = doc.data();
      // Check if active recently (within 2 mins)
      let isActive = false;
      if (data.lastActive) {
          const lastActiveMillis = data.lastActive.toMillis ? data.lastActive.toMillis() : 0;
          if (lastActiveMillis > 0 && now - lastActiveMillis < PRESENCE_TIMEOUT_MS) {
              isActive = true;
          }
      } else {
          // No timestamp yet (pending write), assume active
          isActive = true;
      }

      if (isActive) {
        users.push({
          uid: data.uid,
          username: data.username,
          status: 'online',
          lastActive: data.lastActive?.toMillis ? data.lastActive.toMillis() : now
        });
      }
    });
    callback(users);
  });
};

// --- MESSAGING ---

export const sendMessage = async (text: string, uid: string, username: string, isSystem = false) => {
  try {
    await addDoc(collection(db, MESSAGES_COLLECTION), {
      text,
      uid,
      username,
      createdAt: serverTimestamp(),
      system: isSystem
    });
    
    // Cleanup old messages occasionally
    if (Math.random() < 0.2) {
      cleanupOldMessages();
    }
    return true;
  } catch (e: any) {
    console.error("Error adding document: ", e);
    return false;
  }
};

export const sendAiMessage = async (userText: string, uid: string, username: string) => {
  try {
    const userSent = await sendMessage(userText, uid, username, false);
    if (!userSent) return false;
    // Note: Actual AI response logic would go here using 'ai' instance
    return true; 
  } catch (error) {
    console.error("AI Response Error:", error);
    return true; 
  }
};

const cleanupOldMessages = async () => {
  try {
    const q = query(collection(db, MESSAGES_COLLECTION), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    
    if (snapshot.size > MAX_MESSAGES_LIMIT + 5) {
      const docsToDelete = snapshot.docs.slice(MAX_MESSAGES_LIMIT);
      const promises = docsToDelete.map(doc => deleteDoc(doc.ref));
      await Promise.all(promises);
    }
  } catch (error: any) {
    console.warn("Cleanup warning:", error.message);
  }
};

export const subscribeToMessages = (
  onData: (messages: Message[]) => void, 
  onError?: (error: any) => void
) => {
  const q = query(
    collection(db, MESSAGES_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(MAX_MESSAGES_LIMIT)
  );

  return onSnapshot(q, (snapshot) => {
    const messages = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Message)).reverse();
    onData(messages);
  }, (error) => {
     console.error("Snapshot listener error:", error);
     if (onError) onError(error);
  });
};

export { auth, db };