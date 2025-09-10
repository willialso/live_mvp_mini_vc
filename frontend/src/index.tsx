import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './App.css';
import App from './App';

const rootElement = document.getElementById('root');
if (rootElement) {
  const root = ReactDOM.createRoot(rootElement);
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  root.render(
    isDevelopment ? (
      // Development: Disable StrictMode to eliminate double execution
      <BrowserRouter>
        <App />
      </BrowserRouter>
    ) : (
      // Production: Keep StrictMode for bug-catching
      <React.StrictMode>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </React.StrictMode>
    )
  );
} 