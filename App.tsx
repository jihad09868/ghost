import React, { useEffect, useState, useRef } from 'react';
import { TerminalHeader } from './components/TerminalHeader';
import { MessageList } from './components/MessageList';
import { CommandInput } from './components/CommandInput';
import { LoginScreen } from './components/LoginScreen';
import { UserSidebar } from './components/UserSidebar';
import { 
  signIn, 
  subscribeToMessages, 
  sendMessage, 
  Message, 
  monitorAuthState,
  setupPresence,
  subscribeToOnlineUsers,
  OnlineUser,
  cleanupSession,
  logoutUser
} from './services/firebase';
import { Lock, Ghost } from 'lucide-react';

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [user, setUser] = useState<any>(null);
  const [accessDenied, setAccessDenied] = useState(false);
  
  // State for session persistence
  const [hasLoggedIn, setHasLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const [isLoading, setIsLoading] = useState(true); // Loading state for initial check
  
  const unsubscribeMsgRef = useRef<(() => void) | null>(null);
  const unsubscribeUsersRef = useRef<(() => void) | null>(null);

  // 1. Monitor Auth State & Restore Session
  useEffect(() => {
    const unsubscribeAuth = monitorAuthState((u) => {
      // Check local storage for persistent session
      const savedUsername = localStorage.getItem('ghost_username');

      if (u && savedUsername) {
        // User is authenticated AND we have a local session -> Restore it
        setUser(u);
        setUsername(savedUsername);
        setHasLoggedIn(true);
        setAccessDenied(false);
        initializeListeners();
      } else if (u && !savedUsername) {
        // User exists in Firebase but no local name (rare edge case or cleared cache)
        // Treat as not logged in (stay on Login Screen to get a name)
        setUser(u);
        setHasLoggedIn(false);
      } else {
        // No user, fully logged out
        cleanup();
      }
      
      // Stop loading animation after check is done
      setIsLoading(false);
    });

    return () => {
      unsubscribeAuth();
      cleanup();
    };
  }, []);

  // Helper to start listeners (called on login or restore)
  const initializeListeners = () => {
     if (!unsubscribeMsgRef.current) {
        unsubscribeMsgRef.current = subscribeToMessages(
          (msgs) => setMessages(msgs),
          (error) => {
            if (error?.code === 'permission-denied') setAccessDenied(true);
          }
        );
      }

      if (!unsubscribeUsersRef.current) {
        unsubscribeUsersRef.current = subscribeToOnlineUsers((users) => {
          setOnlineUsers(users);
        });
      }
  };

  const cleanup = () => {
    if (unsubscribeMsgRef.current) {
      unsubscribeMsgRef.current();
      unsubscribeMsgRef.current = null;
    }
    if (unsubscribeUsersRef.current) {
       unsubscribeUsersRef.current();
       unsubscribeUsersRef.current = null;
    }
    setUser(null);
  };

  // 2. Setup Presence
  useEffect(() => {
    if (user && hasLoggedIn && username) {
      // Setup presence heartbeat
      setupPresence(user.uid, username);
      
      return () => {
        // We only stop local intervals here
      };
    }
  }, [user, hasLoggedIn, username]);

  const handleLoginSuccess = async (userEnteredName: string) => {
    setIsLoading(true);
    let currentUser = user;
    if (!currentUser) {
      currentUser = await signIn();
    }
    
    if (currentUser) {
      setUser(currentUser);
      setUsername(userEnteredName);
      setHasLoggedIn(true);
      
      // Save session
      localStorage.setItem('ghost_username', userEnteredName);
      initializeListeners();
    }
    setIsLoading(false);
  };

  const handleLogout = async () => {
    setIsLoading(true);
    if (user) {
      // Explicit cleanup on logout
      await cleanupSession(user.uid);
      await logoutUser();
    }
    
    // Clear session
    localStorage.removeItem('ghost_username');
    setHasLoggedIn(false);
    setUsername('');
    setUser(null);
    cleanup();
    setIsLoading(false);
  };

  const handleSend = async (text: string) => {
    if (user && username) {
      const success = await sendMessage(text, user.uid, username);
      if (!success) {
        console.warn("Message failed to send");
      }
    }
  };

  const handleChatRefresh = () => {
    console.log("Refreshing chat stream...");
  };

  // --- RENDERS ---

  // 1. Loading State (Ghost Animation)
  if (isLoading) {
    return (
      <div className="h-screen w-screen bg-white flex flex-col items-center justify-center overflow-hidden">
        {/* Floating Ghost Animation */}
        <div className="animate-[float_3s_ease-in-out_infinite]">
           <Ghost size={64} className="mb-4 text-black" strokeWidth={1.5} />
        </div>
        <div className="text-xl font-mono font-bold uppercase tracking-[0.2em] animate-pulse">Ghost</div>
        
        <style>{`
          @keyframes float {
            0% { transform: translateY(0px); }
            50% { transform: translateY(-15px); }
            100% { transform: translateY(0px); }
          }
        `}</style>
      </div>
    );
  }

  // 2. Login Screen
  if (!hasLoggedIn) {
    return <LoginScreen onLogin={handleLoginSuccess} />;
  }

  // 3. Access Denied
  if (accessDenied) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-white text-black p-8 text-center border-[2px] border-black m-4">
        <Lock size={48} className="mb-4" />
        <h1 className="text-2xl font-bold mb-4 uppercase tracking-widest">Access Restricted</h1>
        <p className="text-sm border-t border-black pt-4 max-w-md">
          Connection refused. Verify database permissions.
        </p>
      </div>
    );
  }

  // 4. Main App Interface
  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden max-w-7xl mx-auto bg-white text-black shadow-2xl md:my-4 md:border-2 md:border-black">
      
      {/* Header */}
      <TerminalHeader onRefresh={handleChatRefresh} onLogout={handleLogout} />
      
      {/* Middle Section: Chat + Sidebar */}
      <div className="flex-1 flex flex-row overflow-hidden relative">
        
        {/* Chat Area */}
        <div className="flex-1 flex flex-col relative overflow-hidden bg-white">
          {/* Watermark */}
          <div className="absolute inset-0 flex flex-col items-center justify-center opacity-[0.05] pointer-events-none select-none z-0">
            <Ghost size={300} strokeWidth={1} className="mb-4" />
            <h1 className="text-9xl font-bold text-black tracking-tighter">GHOST</h1>
          </div>
          
          <div className="flex-1 overflow-hidden z-10 relative">
             <MessageList messages={messages} currentUserUid={user?.uid} />
          </div>
        </div>

        {/* Sidebar on the RIGHT */}
        <UserSidebar 
          onlineUsers={onlineUsers} 
          currentUserUid={user?.uid} 
          onRefresh={handleChatRefresh}
        />

      </div>

      {/* Input Area - Full Width at Bottom - Removed border-t-2 */}
      <div className="z-20 relative bg-white w-full">
          <CommandInput onSend={handleSend} disabled={!user} onlineUsers={onlineUsers} />
      </div>
    </div>
  );
};

export default App;