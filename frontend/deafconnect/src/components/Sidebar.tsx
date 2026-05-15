import React from 'react';
import { 
  FaHome, 
  FaCamera, 
  FaComments, 
  FaBook, 
  FaCog, 
  FaQuestionCircle,
  FaSignOutAlt 
} from 'react-icons/fa';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, onLogout }) => {
  const menuItems = [
    { id: 'translate', label: 'Translate', icon: <FaCamera />, color: '#00ff88' },
    { id: 'chat', label: 'AI Chatbot', icon: <FaComments />, color: '#00ff88' },
    { id: 'instructions', label: 'How to Use', icon: <FaBook />, color: '#00ff88' },
    { id: 'settings', label: 'Settings', icon: <FaCog />, color: '#00ff88' },
  ];

  return (
    <div style={{
      width: '250px',
      backgroundColor: '#0a1a0a',
      height: '100vh',
      position: 'fixed',
      left: 0,
      top: 0,
      boxShadow: '2px 0 20px rgba(0,255,136,0.1)',
      borderRight: '1px solid rgba(0,255,136,0.2)',
      zIndex: 1000
    }}>
      {/* Logo Section */}
      <div style={{
        padding: '30px 20px',
        textAlign: 'center',
        borderBottom: '1px solid rgba(0,255,136,0.2)',
        marginBottom: '20px'
      }}>
        <img 
          src="/src/images/logo.png" 
          alt="Akaleta Logo" 
          style={{
            width: '80px',
            height: '80px',
            marginBottom: '15px',
            borderRadius: '50%',
            border: '2px solid #00ff88',
            boxShadow: '0 0 20px rgba(0,255,136,0.3)',
            objectFit: 'cover'
          }}
        />
        <h2 style={{ 
          color: '#00ff88', 
          margin: '10px 0 0',
          fontSize: '20px',
          letterSpacing: '2px',
          textShadow: '0 0 10px rgba(0,255,136,0.5)'
        }}>
          AKALETA
        </h2>
        <p style={{ color: '#4a8a4a', fontSize: '11px', marginTop: '5px' }}>
          Nigerian Sign Language
        </p>
      </div>

      {/* Menu Items */}
      <div style={{ padding: '0 15px' }}>
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            style={{
              width: '100%',
              padding: '12px 15px',
              marginBottom: '8px',
              backgroundColor: activeTab === item.id ? 'rgba(0,255,136,0.15)' : 'transparent',
              border: activeTab === item.id ? '1px solid rgba(0,255,136,0.3)' : '1px solid transparent',
              borderRadius: '12px',
              color: activeTab === item.id ? '#00ff88' : '#8aa88a',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              fontSize: '14px',
              fontWeight: activeTab === item.id ? 'bold' : 'normal',
              transition: 'all 0.2s',
              fontFamily: 'inherit'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(0,255,136,0.1)';
              e.currentTarget.style.borderColor = 'rgba(0,255,136,0.2)';
            }}
            onMouseLeave={(e) => {
              if (activeTab !== item.id) {
                e.currentTarget.style.backgroundColor = 'transparent';
                e.currentTarget.style.borderColor = 'transparent';
              }
            }}
          >
            <span style={{ fontSize: '18px', color: item.color }}>{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {/* Logout Button at Bottom */}
      <div style={{
        position: 'absolute',
        bottom: '20px',
        left: '15px',
        right: '15px'
      }}>
        <button
          onClick={onLogout}
          style={{
            width: '100%',
            padding: '12px 15px',
            backgroundColor: 'rgba(139,58,58,0.2)',
            border: '1px solid rgba(139,58,58,0.3)',
            borderRadius: '12px',
            color: '#ff8888',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            fontSize: '14px',
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'rgba(139,58,58,0.3)';
            e.currentTarget.style.borderColor = 'rgba(139,58,58,0.5)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'rgba(139,58,58,0.2)';
            e.currentTarget.style.borderColor = 'rgba(139,58,58,0.3)';
          }}
        >
          <FaSignOutAlt /> <span>Logout</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;