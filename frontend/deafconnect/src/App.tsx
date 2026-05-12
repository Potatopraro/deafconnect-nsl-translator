import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import Login from './pages/Login';
import ProtectedRoute from './components/ProtectedRoute';
import Sidebar from './components/Sidebar';
import Instructions from './components/Instructions';
import Settings from './components/Settings';
import TranslatorContent from './components/TranslatorContent';

// This is the main app layout with sidebar
const MainApp: React.FC = () => {
  const navigate = useNavigate();
  const userEmail = localStorage.getItem('userEmail');
  const [activeTab, setActiveTab] = useState('translate');

  const handleLogout = () => {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('userEmail');
    navigate('/');
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'translate':
        return <TranslatorContent />;
      case 'chat':
        return <TranslatorContent initialMode="chat" />;
      case 'instructions':
        return <Instructions />;
      case 'settings':
        return <Settings />;
      default:
        return <TranslatorContent />;
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0d1a0d' }}>
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} onLogout={handleLogout} />
      <div style={{ 
        marginLeft: '250px', 
        flex: 1, 
        padding: '20px',
        maxHeight: '100vh',
        overflowY: 'auto'
      }}>
        <div style={{
          backgroundColor: '#1a2a1a',
          borderRadius: '16px',
          padding: '10px 20px',
          marginBottom: '20px',
          borderLeft: '3px solid #00ff88'
        }}>
          <p style={{ color: '#8aa88a', margin: 0 }}>
            👤 Logged in as: <span style={{ color: '#00ff88', fontWeight: 'bold' }}>{userEmail}</span>
          </p>
        </div>
        {renderContent()}
      </div>
    </div>
  );
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route
          path="/translator"
          element={
            <ProtectedRoute>
              <MainApp />
            </ProtectedRoute>
          }
        />
      </Routes>
    </Router>
  );
}

export default App;