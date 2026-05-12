import React from 'react';
import { FaHandPeace, FaMicrophone, FaComments, FaCamera, FaVolumeUp, FaLightbulb } from 'react-icons/fa';

const Instructions: React.FC = () => {
  const steps = [
    {
      icon: <FaCamera style={{ fontSize: '32px' }} />,
      title: "1. Start Camera",
      description: "Click 'Start Camera' and allow camera access. Position your hands clearly in the frame.",
      color: "#00ff88"
    },
    {
      icon: <FaHandPeace style={{ fontSize: '32px' }} />,
      title: "2. Make a Sign",
      description: "Perform a Nigerian Sign Language gesture in front of the camera. Ensure good lighting.",
      color: "#00ff88"
    },
    {
      icon: <FaMicrophone style={{ fontSize: '32px' }} />,
      title: "3. Translate",
      description: "Click 'Capture & Translate Sign' to convert your sign to text and speech.",
      color: "#00ff88"
    },
    {
      icon: <FaComments style={{ fontSize: '32px' }} />,
      title: "4. AI Chatbot",
      description: "Switch to Chatbot mode to have conversations. Type or use 'Sign to Chat' feature.",
      color: "#00ff88"
    },
    {
      icon: <FaVolumeUp style={{ fontSize: '32px' }} />,
      title: "5. Audio Output",
      description: "Translations and AI responses will be spoken aloud automatically.",
      color: "#00ff88"
    },
    {
      icon: <FaLightbulb style={{ fontSize: '32px' }} />,
      title: "Pro Tips",
      description: "• Use good lighting\n• Keep hands in frame\n• Sign clearly\n• Check backend is running",
      color: "#ffaa00"
    }
  ];

  return (
    <div style={{
      backgroundColor: '#0d1a0d',
      borderRadius: '20px',
      padding: '30px',
      boxShadow: '0 8px 20px rgba(0,0,0,0.3)',
      border: '1px solid rgba(0,255,136,0.2)'
    }}>
      <div style={{ textAlign: 'center', marginBottom: '30px' }}>
        <h2 style={{ color: '#00ff88', marginBottom: '10px', textShadow: '0 0 10px rgba(0,255,136,0.3)' }}>
          📖 How to Use DeafConnect
        </h2>
        <p style={{ color: '#8aa88a' }}>
          Your complete guide to Nigerian Sign Language translation
        </p>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '20px'
      }}>
        {steps.map((step, index) => (
          <div
            key={index}
            style={{
              backgroundColor: '#1a2a1a',
              borderRadius: '16px',
              padding: '20px',
              borderLeft: `4px solid ${step.color}`,
              transition: 'transform 0.2s',
              cursor: 'pointer'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-5px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <div style={{ color: step.color, marginBottom: '15px' }}>
              {step.icon}
            </div>
            <h3 style={{ color: '#ffffff', marginBottom: '10px', fontSize: '18px' }}>
              {step.title}
            </h3>
            <p style={{ color: '#aaccaa', fontSize: '14px', lineHeight: '1.5', whiteSpace: 'pre-line' }}>
              {step.description}
            </p>
          </div>
        ))}
      </div>

      {/* Quick Stats */}
      <div style={{
        marginTop: '30px',
        padding: '20px',
        backgroundColor: '#0a1a0a',
        borderRadius: '16px',
        border: '1px solid rgba(0,255,136,0.2)',
        textAlign: 'center'
      }}>
        <p style={{ color: '#00ff88', fontSize: '14px' }}>
          ⚡ Supports 137+ Nigerian Sign Language words & phrases | Real-time translation | AI-powered chatbot
        </p>
      </div>
    </div>
  );
};

export default Instructions;