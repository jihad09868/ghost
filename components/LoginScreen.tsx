import React, { useState, useEffect } from 'react';
import { ArrowRight, ShieldCheck, Terminal, Loader } from 'lucide-react';

interface LoginScreenProps {
  onLogin: (username: string) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [stage, setStage] = useState<'form' | 'connecting'>('form');
  const [timeLeft, setTimeLeft] = useState(30);
  const [shapeIndex, setShapeIndex] = useState(0);
  const [error, setError] = useState('');

  // Geometric shapes for the loading animation
  const shapes = ['■', '◢', '◣', '◤', '◥', '▲', '▼', '◆', '●'];

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (username.length < 5) {
      setError('Username must be at least 5 characters.');
      return;
    }
    if (password.length < 5) {
      setError('Password must be at least 5 characters.');
      return;
    }

    setStage('connecting');
  };

  useEffect(() => {
    if (stage === 'connecting') {
      // 1. Countdown logic
      const countdownInterval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) return 0;
          return prev - 1;
        });
      }, 1000);

      // 2. Shape shifting animation
      const shapeInterval = setInterval(() => {
        setShapeIndex((prev) => (prev + 1) % shapes.length);
      }, 200);

      // 3. Random redirection logic (3-10 seconds)
      const randomWaitTime = Math.floor(Math.random() * (10000 - 3000 + 1)) + 3000;
      
      const redirectTimer = setTimeout(() => {
        onLogin(username);
      }, randomWaitTime);

      return () => {
        clearInterval(countdownInterval);
        clearInterval(shapeInterval);
        clearTimeout(redirectTimer);
      };
    }
  }, [stage, onLogin, username, shapes.length]);

  if (stage === 'connecting') {
    return (
      <div className="h-screen w-screen bg-white text-black font-mono flex flex-col items-center justify-center p-8 relative overflow-hidden">
        
        {/* Centered Content */}
        <div className="flex flex-col items-center gap-8 z-10">
           {/* Shape Shifting Animation */}
           <div className="text-6xl md:text-8xl font-black animate-pulse">
             {shapes[shapeIndex]}
           </div>

           <div className="text-center space-y-2">
             <h2 className="text-xl md:text-2xl font-bold tracking-tighter uppercase">
               Wait for chatbox
             </h2>
             <div className="h-1 w-32 bg-gray-200 mx-auto overflow-hidden relative">
                <div className="absolute inset-y-0 left-0 bg-black animate-[loading_1.5s_ease-in-out_infinite] w-1/2"></div>
             </div>
           </div>

           <div className="font-bold text-4xl font-mono">
             00:{timeLeft < 10 ? `0${timeLeft}` : timeLeft}
           </div>
        </div>

        {/* Decorative background elements to add to the 'shape' vibe */}
        <div className="absolute top-10 left-10 text-9xl opacity-5 pointer-events-none rotate-12">▲</div>
        <div className="absolute bottom-10 right-10 text-9xl opacity-5 pointer-events-none -rotate-12">▼</div>
        
        <style>{`
          @keyframes loading {
            0% { left: -50%; }
            100% { left: 100%; }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-white flex flex-col items-center justify-center font-mono p-4 text-black">
      <div className="w-full max-w-sm border-2 border-black p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] bg-white relative transition-transform duration-500">
        
        <div className="absolute -top-3 left-4 bg-white px-2 font-bold text-lg flex items-center gap-2">
          <Terminal size={20} />
          LOGIN_GATEWAY
        </div>

        <div className="mb-8 text-center mt-2">
          <h2 className="text-lg font-bold uppercase tracking-wide">Welcome to Ghost Community Chat</h2>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-wider block">Username</label>
            <input 
              type="text" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-gray-50 border-b-2 border-black p-2 outline-none font-bold focus:bg-gray-100 transition-colors placeholder:font-normal placeholder:text-gray-400"
              placeholder="Enter username..."
              autoFocus
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold uppercase tracking-wider block">Password</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-gray-50 border-b-2 border-black p-2 outline-none font-bold focus:bg-gray-100 transition-colors placeholder:font-normal placeholder:text-gray-400"
              placeholder="Enter password..."
            />
          </div>

          {error && (
            <div className="text-red-600 text-xs font-bold uppercase tracking-wide">
              > ERROR: {error}
            </div>
          )}

          <button 
            type="submit" 
            className="w-full bg-black text-white p-3 font-bold uppercase tracking-widest hover:bg-gray-800 transition-all flex items-center justify-center gap-2 group disabled:opacity-50 active:scale-95"
          >
            Connect
            <ArrowRight size={16} className="group-hover:translate-x-2 transition-transform duration-300" />
          </button>
        </form>

        <div className="mt-6 flex justify-center text-xs text-gray-400 gap-2">
          <ShieldCheck size={14} />
          <span>256-BIT ENCRYPTION ACTIVE</span>
        </div>
      </div>
    </div>
  );
};