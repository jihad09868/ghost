import React, { useState } from 'react';
import { OnlineUser } from '../services/firebase';
import { Users, RefreshCw } from 'lucide-react';

interface UserSidebarProps {
  onlineUsers: OnlineUser[];
  currentUserUid?: string;
  onRefresh?: () => void;
}

export const UserSidebar: React.FC<UserSidebarProps> = ({ onlineUsers, currentUserUid, onRefresh }) => {
  const [isReloading, setIsReloading] = useState(false);

  const handleReload = () => {
    setIsReloading(true);
    if (onRefresh) onRefresh();
    
    // Visual feedback
    setTimeout(() => {
      setIsReloading(false);
    }, 1000);
  };

  return (
    // Sidebar adjusted for Right side: 
    // - w-28 for mobile (slightly wider than before for names)
    // - md:w-64 desktop
    // - No border ("kono line taino nh") as requested, just bg-gray-50 for subtle separation if needed, or white.
    <div className="w-28 md:w-64 bg-white flex flex-col h-full overflow-hidden shrink-0 border-l border-gray-100">
      
      {/* Sidebar Header */}
      <div className="p-2 md:p-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
           <Users size={14} />
           <span className="hidden md:inline text-xs font-bold uppercase tracking-wider">Nodes</span>
        </div>
        <button 
          onClick={handleReload}
          className="p-1 hover:bg-black hover:text-white transition-colors rounded active:scale-95"
          title="Refresh List"
        >
          <RefreshCw size={12} className={isReloading ? 'animate-spin' : ''} />
        </button>
      </div>
      
      {/* List */}
      <div className="flex-1 overflow-y-auto p-1 space-y-1">
        {onlineUsers.length === 0 ? (
          <div className="text-[10px] text-gray-400 p-2 text-center animate-pulse">Scanning...</div>
        ) : (
          onlineUsers.map((user) => {
            const isMe = user.uid === currentUserUid;
            return (
              <div 
                key={user.uid} 
                className={`text-[10px] md:text-xs font-mono p-1.5 flex items-center gap-2 group hover:bg-black hover:text-white transition-colors cursor-default rounded-sm ${
                  isMe ? 'font-bold bg-gray-100' : ''
                }`}
              >
                <span className="truncate w-full block pl-2">
                   {user.username}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};