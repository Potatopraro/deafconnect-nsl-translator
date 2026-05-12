import React, { useState } from 'react';

const Settings: React.FC = () => {
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [autoTranslate, setAutoTranslate] = useState(false);
  const [theme, setTheme] = useState('neon-dark');

  return (
    <div style={{
      backgroundColor: '#0d1a0d',
      borderRadius: '20px',
      padding: '30px',
      boxShadow: '0 8px 20px rgba(0,0,0,0.3)',
      border: '1px solid rgba(0,255,136,0.2)'
    }}>
      <h2 style={{ color: '#00ff88', marginBottom: '30px', textShadow: '0 0 10px rgba(0,255,136,0.3)' }}>
        ⚙️ Settings
      </h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Audio Toggle */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '15px',
          backgroundColor: '#1a2a1a',
          borderRadius: '12px'
        }}>
          <div>
            <h3 style={{ color: '#ffffff', marginBottom: '5px' }}>🔊 Audio Output</h3>
            <p style={{ color: '#8aa88a', fontSize: '12px' }}>Enable/disable voice feedback</p>
          </div>
          <button
            onClick={() => setAudioEnabled(!audioEnabled)}
            style={{
              padding: '10px 20px',
              backgroundColor: audioEnabled ? '#00ff88' : '#4a6a4a',
              color: audioEnabled ? '#0a1a0a' : '#ffffff',
              border: 'none',
              borderRadius: '10px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            {audioEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Auto Translate Toggle */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '15px',
          backgroundColor: '#1a2a1a',
          borderRadius: '12px'
        }}>
          <div>
            <h3 style={{ color: '#ffffff', marginBottom: '5px' }}>🔄 Auto Translate</h3>
            <p style={{ color: '#8aa88a', fontSize: '12px' }}>Automatically translate signs (experimental)</p>
          </div>
          <button
            onClick={() => setAutoTranslate(!autoTranslate)}
            style={{
              padding: '10px 20px',
              backgroundColor: autoTranslate ? '#00ff88' : '#4a6a4a',
              color: autoTranslate ? '#0a1a0a' : '#ffffff',
              border: 'none',
              borderRadius: '10px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            {autoTranslate ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Theme Selector */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '15px',
          backgroundColor: '#1a2a1a',
          borderRadius: '12px'
        }}>
          <div>
            <h3 style={{ color: '#ffffff', marginBottom: '5px' }}>🎨 Theme</h3>
            <p style={{ color: '#8aa88a', fontSize: '12px' }}>Neon Dark Jungle Green (Fixed)</p>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <div style={{
              width: '30px',
              height: '30px',
              backgroundColor: '#00ff88',
              borderRadius: '8px',
              boxShadow: '0 0 10px #00ff88'
            }} />
            <div style={{
              width: '30px',
              height: '30px',
              backgroundColor: '#1a2a1a',
              borderRadius: '8px',
              border: '1px solid #00ff88'
            }} />
          </div>
        </div>

        {/* Backend Status */}
        <div style={{
          padding: '15px',
          backgroundColor: '#1a2a1a',
          borderRadius: '12px',
          textAlign: 'center'
        }}>
          <p style={{ color: '#00ff88', fontSize: '12px' }}>
            ✅ Backend Status: Running on http://localhost:8000
          </p>
          <p style={{ color: '#8aa88a', fontSize: '10px', marginTop: '5px' }}>
            Make sure your backend server is running for translation features
          </p>
        </div>
      </div>
    </div>
  );
};

export default Settings;