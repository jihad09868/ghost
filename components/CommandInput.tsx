import React, { useState, FormEvent, useEffect, useRef } from 'react';
import { CornerDownLeft, Ghost } from 'lucide-react';
import { OnlineUser } from '../services/firebase';

interface CommandInputProps {
  onSend: (text: string) => void;
  disabled?: boolean;
  onlineUsers: OnlineUser[];
}

export const CommandInput: React.FC<CommandInputProps> = ({ onSend, disabled, onlineUsers }) => {
  const [input, setInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredUsers, setFilteredUsers] = useState<OnlineUser[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const lastAtPos = input.lastIndexOf('@');
    
    if (lastAtPos !== -1 && lastAtPos < input.length) {
      const isStart = lastAtPos === 0;
      const isPrecededBySpace = input[lastAtPos - 1] === ' ';
      
      if (isStart || isPrecededBySpace) {
        const query = input.slice(lastAtPos + 1);
        if (!query.includes(' ')) {
           const matches = onlineUsers.filter(u => 
             u.username.toLowerCase().startsWith(query.toLowerCase())
           );
           setFilteredUsers(matches);
           setShowSuggestions(matches.length > 0);
           return;
        }
      }
    }
    setShowSuggestions(false);
  }, [input, onlineUsers]);

  const handleMentionClick = (username: string) => {
    const lastAtPos = input.lastIndexOf('@');
    if (lastAtPos !== -1) {
      const newValue = input.substring(0, lastAtPos) + `@${username} ` + input.substring(input.length);
      setInput(newValue);
      setShowSuggestions(false);
      inputRef.current?.focus();
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || disabled) return;
    
    onSend(input);
    setInput('');
    setShowSuggestions(false);
  };

  return (
    <div className="p-3 md:p-4 bg-white relative w-full">
      
      {/* Suggestions Popup */}
      {showSuggestions && (
        <div className="absolute bottom-full left-4 mb-2 w-64 bg-white border-2 border-black shadow-lg z-50 max-h-48 overflow-y-auto rounded-lg">
          <div className="bg-black text-white text-[10px] px-2 py-1 uppercase font-bold tracking-widest">
            Suggest Node
          </div>
          {filteredUsers.map(user => (
            <button
              key={user.uid}
              type="button"
              onClick={() => handleMentionClick(user.username)}
              className="w-full text-left px-3 py-2 text-sm font-mono hover:bg-gray-100 flex items-center justify-between group"
            >
              <span>@{user.username}</span>
              <span className="opacity-0 group-hover:opacity-100 text-[10px] text-gray-500">TAB</span>
            </button>
          ))}
        </div>
      )}

      {/* Input Form with Rounded Styles */}
      <form 
        onSubmit={handleSubmit} 
        className="flex items-center gap-2 relative bg-gray-50 p-2 rounded-[2rem] border border-transparent focus-within:border-black transition-colors"
      >
        <span className="text-black pl-3 animate-pulse">
          <Ghost size={20} />
        </span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type here.."
          className="flex-1 bg-transparent border-none outline-none text-black font-mono text-base placeholder-gray-400 py-1"
          autoFocus
          disabled={disabled}
        />
        <button 
          type="submit" 
          disabled={disabled || !input.trim()}
          className="bg-black text-white p-3 rounded-full hover:bg-gray-800 transition-colors disabled:opacity-30 disabled:hover:bg-black aspect-square flex items-center justify-center shrink-0"
        >
          <CornerDownLeft size={16} />
        </button>
      </form>
    </div>
  );
};