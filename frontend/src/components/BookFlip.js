import React, { useState } from 'react';
import Login from './Login';
import Register from './Register';
import './BookFlip.css';

const BookFlip = () => {
  const [isFlipped, setIsFlipped] = useState(false);

  const handleToggle = () => {
    setIsFlipped(!isFlipped);
  };

  return (
    <div className="book-wrapper">
      <div className={`book-container ${isFlipped ? 'flipped' : ''}`}>
        <div className="book-page login-page">
          <Login onToggle={handleToggle} />
        </div>
        <div className="book-page register-page">
          <Register onToggle={handleToggle} />
        </div>
      </div>
    </div>
  );
};

export default BookFlip;