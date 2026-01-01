import React, { useState, useEffect } from 'react';
import { Activity, RotateCw, Power } from 'lucide-react';

interface TerminalHeaderProps {
  onRefresh?: () => void;
  onLogout?: () => void;
}

export const TerminalHeader: React.FC<TerminalHeaderProps> = ({ onRefresh, onLogout }) => {
  const [reverseTime, setReverseTime] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);
      
      const diff = endOfDay.getTime() - now.getTime();
      
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      const h = hours < 10 ? `0${hours}` : hours;
      const m = minutes < 10 ? `0${minutes}` : minutes;
      const s = seconds < 10 ? `0${seconds}` : seconds;

      setReverseTime(`-${h}:${m}:${s}`);
    };

    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleRefresh = () => {
    if (onRefresh) {
      setIsRefreshing(true);
      onRefresh();
      setTimeout(() => setIsRefreshing(false), 1000);
    }
  };

  return (
    <div className="w-full flex justify-between items-center bg-white border-b-2 border-black p-3 z-20 relative select-none">
      <div className="flex items-center gap-3">
        <div className="bg-black text-white px-2 py-0.5 font-bold text-xs uppercase tracking-wider">
          Ghost-Community
        </div>
        <div className="hidden md:flex items-center gap-2 text-xs text-gray-500">
           <span>// ENCRYPTED_CHANNEL</span>
        </div>
      </div>
      
      <div className="flex items-center gap-4 text-xs font-bold">
        <div className="flex items-center gap-2 text-black mr-2">
           <span>T{reverseTime}</span>
        </div>
        
        <div className="flex items-center gap-2 border-l-2 border-gray-200 pl-4">
          {onRefresh && (
            <button 
              onClick={handleRefresh}
              className="hover:bg-gray-100 p-1 rounded transition-colors"
              title="Refresh Chat Stream"
            >
              <RotateCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
            </button>
          )}
          
          {onLogout && (
             <button 
              onClick={onLogout}
              className="hover:bg-red-50 hover:text-red-600 p-1 rounded transition-colors group"
              title="Disconnect Session"
             >
               <Power size={14} />
             </button>
          )}
        </div>
      </div>
    </div>
  );
};