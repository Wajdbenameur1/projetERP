import React from 'react';
import Login from './Login';
import './BookFlip.css';

const BookFlip = () => {
  return (
    <div className="book-wrapper">
      <div className="book-container">
        <div className="book-page login-page">
          <Login />
        </div>
      </div>
    </div>
  );
};

export default BookFlip;