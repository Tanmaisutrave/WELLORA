import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/index.css';
import { useAuthStore } from './store/authStore';

// Re-inject persisted JWT tokens into the Axios client before the first render.
// This ensures protected API calls work after a page refresh.
useAuthStore.getState().hydrateTokens();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
