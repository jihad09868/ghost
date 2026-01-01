import React, { useRef, useEffect } from 'react';
import { Message } from '../services/firebase';

interface MessageListProps {
  messages: Message[];
  currentUserUid?: string;
}

export const MessageList: React.FC<MessageListProps> = ({ messages, currentUserUid }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const formatTime = (timestamp: any) => {
    if (!timestamp) return '--:--:--';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' });
  };

  // Function to parse text and highlight mentions
  const renderTextWithMentions = (text: string) => {
    // Regex to find @username words
    const parts = text.split(/(@\w+)/g);
    
    return parts.map((part, index) => {
      if (part.startsWith('@')) {
        return (
          <span key={index} className="bg-black text-white px-1 rounded mx-0.5 font-bold">
            {part}
          </span>
        );
      }
      return part;
    });
  };

  return (
    <div className="h-full flex-1 overflow-y-auto p-4 md:p-6 space-y-3 font-mono text-sm">
      {/* Messages */}
      {messages.map((msg) => {
        const isMe = msg.uid === currentUserUid;
        
        // Use the username from the message, fallback to default logic if missing
        let displayUsername = msg.username || `USER_${msg.uid.slice(0, 4)}`;
        let labelClass = 'text-gray-500';
        
        if (isMe) {
            // Even if it's me, showing the username I chose is often better in this chat style,
            // but let's keep the 'YOU' indicator or add the name.
            displayUsername = `${msg.username} (YOU)`;
            labelClass = 'text-black font-bold bg-gray-100 px-1';
        } else if (msg.system) {
            displayUsername = 'SYSTEM';
            labelClass = 'text-black font-bold bg-gray-200 px-1';
        }

        return (
          <div key={msg.id} className="group flex gap-3 items-start hover:bg-gray-50 p-1 -mx-1 rounded">
            <span className="text-gray-400 shrink-0 select-none text-xs pt-0.5 font-light">
              {formatTime(msg.createdAt)}
            </span>
            
            <div className="flex flex-col md:flex-row md:items-baseline md:gap-2 flex-1">
              <span className={`text-xs uppercase tracking-wider shrink-0 whitespace-nowrap ${labelClass}`}>
                {displayUsername}
              </span>
              <span className="text-black leading-relaxed break-words whitespace-pre-wrap">
                {renderTextWithMentions(msg.text)}
              </span>
            </div>
          </div>
        );
      })}
      
      {/* Empty State / Welcome */}
      {messages.length === 0 && (
        <div className="h-full flex items-center justify-center text-gray-300 text-xs uppercase tracking-widest">
          No signals detected
        </div>
      )}
      
      <div ref={bottomRef} />
    </div>
  );
};