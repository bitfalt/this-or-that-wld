'use client';

import { useState, useEffect } from 'react';

export function QuestionTimer() {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const updateTimer = () => {
      const now = new Date();
      const utc = new Date(now.getTime() + now.getTimezoneOffset() * 60000);
      
      // Next reset is at 12:01 AM UTC tomorrow
      const tomorrow = new Date(utc);
      tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
      tomorrow.setUTCHours(0, 1, 0, 0); // 12:01 AM UTC
      
      const timeUntilReset = tomorrow.getTime() - utc.getTime();
      
      if (timeUntilReset <= 0) {
        setTimeLeft('New questions available!');
        return;
      }
      
      const hours = Math.floor(timeUntilReset / (1000 * 60 * 60));
      const minutes = Math.floor((timeUntilReset % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((timeUntilReset % (1000 * 60)) / 1000);
      
      setTimeLeft(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
    };

    // Update immediately
    updateTimer();
    
    // Update every second
    const interval = setInterval(updateTimer, 1000);
    
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="text-center py-2 px-4 bg-gradient-to-r from-blue-500 to-purple-500 text-white text-sm font-medium">
      <div className="flex items-center justify-center space-x-2">
        <span>⏰</span>
        <span>New questions in: {timeLeft}</span>
      </div>
    </div>
  );
}