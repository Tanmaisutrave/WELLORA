import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AppRouter } from './routes/AppRouter';
import { ToastNotifications } from './components/common/ToastNotifications';

function App() {
  return (
    <BrowserRouter>
      <AppRouter />
      <ToastNotifications />
    </BrowserRouter>
  );
}

export default App;
