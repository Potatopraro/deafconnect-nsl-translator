import React, { useRef, useState, useEffect } from 'react';

interface TranslatorContentProps {
  initialMode?: string;
}

const TranslatorContent: React.FC<TranslatorContentProps> = ({ initialMode = 'translate' }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [translationResult, setTranslationResult] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<{role: string, content: string}[]>([]);
  const [activeMode, setActiveMode] = useState<'translate' | 'chat'>(initialMode as 'translate' | 'chat');

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setIsCameraOn(true);
    } catch (error) {
      alert('Could not access camera. Please allow camera permissions.');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      const tracks = stream.getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraOn(false);
  };

  const captureAndTranslate = async () => {
    if (!videoRef.current) return;
    
    setIsTranslating(true);
    setTranslationResult('Translating...');
    
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx?.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/jpeg');
    });
    
    if (!blob) {
      setTranslationResult('Failed to capture image');
      setIsTranslating(false);
      return;
    }
    
    const formData = new FormData();
    formData.append('image', blob, 'sign.jpg');
    
    try {
      const response = await fetch('http://localhost:8000/api/translate', {
        method: 'POST',
        body: formData,
      });
      
      if (response.ok) {
        const data = await response.json();
        setTranslationResult(data.text || 'No sign detected');
        const utterance = new SpeechSynthesisUtterance(data.text || 'No sign detected');
        window.speechSynthesis.speak(utterance);
      } else {
        setTranslationResult('Translation failed. Backend not responding.');
      }
    } catch (error) {
      setTranslationResult('Backend not connected. Please start the backend server.');
    }
    
    setIsTranslating(false);
  };

  const sendChatMessage = async () => {
    if (!chatInput.trim()) return;
    
    setChatHistory(prev => [...prev, { role: 'user', content: chatInput }]);
    const userMessage = chatInput;
    setChatInput('');
    
    try {
      const response = await fetch('http://localhost:8000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage }),
      });
      
      if (response.ok) {
        const data = await response.json();
        setChatHistory(prev => [...prev, { role: 'assistant', content: data.reply }]);
        const utterance = new SpeechSynthesisUtterance(data.reply);
        window.speechSynthesis.speak(utterance);
      } else {
        setChatHistory(prev => [...prev, { role: 'assistant', content: 'Sorry, I am having trouble connecting.' }]);
      }
    } catch (error) {
      setChatHistory(prev => [...prev, { role: 'assistant', content: 'Backend not connected. Please start the server.' }]);
    }
  };

  const signToChat = async () => {
    if (!videoRef.current) return;
    
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx?.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/jpeg');
    });
    
    if (!blob) return;
    
    const formData = new FormData();
    formData.append('image', blob, 'sign.jpg');
    
    try {
      const response = await fetch('http://localhost:8000/api/translate', {
        method: 'POST',
        body: formData,
      });
      
      if (response.ok) {
        const data = await response.json();
        setChatHistory(prev => [...prev, { role: 'user', content: `[Signed]: ${data.text}` }]);
        
        const aiResponse = await fetch('http://localhost:8000/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: data.text }),
        });
        
        if (aiResponse.ok) {
          const aiData = await aiResponse.json();
          setChatHistory(prev => [...prev, { role: 'assistant', content: aiData.reply }]);
          const utterance = new SpeechSynthesisUtterance(aiData.reply);
          window.speechSynthesis.speak(utterance);
        }
      }
    } catch (error) {
      console.error('Sign to chat error:', error);
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const bubbleStyle = {
    backgroundColor: '#1a2a1a',
    borderRadius: '20px',
    padding: '25px',
    boxShadow: '0 8px 25px rgba(0,255,136,0.15)',
    marginBottom: '20px',
    border: '1px solid rgba(0,255,136,0.2)'
  };

  const neonButton = {
    padding: '12px 24px',
    margin: '8px',
    border: 'none',
    borderRadius: '12px',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
    transition: 'all 0.2s',
    boxShadow: '0 4px 15px rgba(0,0,0,0.3)'
  };

  const primaryButton = {
    ...neonButton,
    backgroundColor: '#00ff88',
    color: '#0a1a0a'
  };

  const secondaryButton = {
    ...neonButton,
    backgroundColor: '#2a4a2a',
    color: '#00ff88',
    border: '1px solid rgba(0,255,136,0.3)'
  };

  const dangerButton = {
    ...neonButton,
    backgroundColor: '#8b3a3a',
    color: '#ffaaaa'
  };

  return (
    <div>
      {/* Mode Toggle */}
      <div style={{ display: 'flex', gap: '15px', marginBottom: '25px' }}>
        <button
          onClick={() => setActiveMode('translate')}
          style={{
            ...(activeMode === 'translate' ? primaryButton : secondaryButton),
            borderRadius: '30px',
            padding: '12px 30px'
          }}
        >
          📸 Translate Mode
        </button>
        <button
          onClick={() => setActiveMode('chat')}
          style={{
            ...(activeMode === 'chat' ? primaryButton : secondaryButton),
            borderRadius: '30px',
            padding: '12px 30px'
          }}
        >
          💬 AI Chatbot Mode
        </button>
      </div>

      {/* Camera Bubble */}
      <div style={bubbleStyle}>
        <h3 style={{ color: '#00ff88', marginTop: 0, marginBottom: '15px', textShadow: '0 0 5px rgba(0,255,136,0.3)' }}>
          🎥 Camera Feed
        </h3>
        <div style={{ textAlign: 'center' }}>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            style={{
              width: '100%',
              maxWidth: '640px',
              borderRadius: '16px',
              border: '2px solid #00ff88',
              backgroundColor: '#0a1a0a',
              boxShadow: '0 0 20px rgba(0,255,136,0.2)'
            }}
          />
          <div style={{ marginTop: '15px' }}>
            {!isCameraOn ? (
              <button onClick={startCamera} style={primaryButton}>
                🎥 Start Camera
              </button>
            ) : (
              <button onClick={stopCamera} style={dangerButton}>
                ⏹️ Stop Camera
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Translate Mode Content */}
      {activeMode === 'translate' && (
        <div style={bubbleStyle}>
          <h3 style={{ color: '#00ff88', marginTop: 0, marginBottom: '15px' }}>
            📝 Sign Translation
          </h3>
          <div style={{ textAlign: 'center' }}>
            <button
              onClick={captureAndTranslate}
              disabled={!isCameraOn || isTranslating}
              style={{
                ...primaryButton,
                opacity: (!isCameraOn || isTranslating) ? 0.5 : 1
              }}
            >
              {isTranslating ? '⏳ Translating...' : '📸 Capture & Translate Sign'}
            </button>
            
            <div style={{
              marginTop: '20px',
              padding: '25px',
              backgroundColor: '#0a1a0a',
              borderRadius: '16px',
              fontSize: '28px',
              fontWeight: 'bold',
              color: '#00ff88',
              minHeight: '100px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid rgba(0,255,136,0.2)',
              textShadow: '0 0 10px rgba(0,255,136,0.5)'
            }}>
              {translationResult || '🤟 Waiting for sign...'}
            </div>
          </div>
        </div>
      )}

      {/* Chatbot Mode Content */}
      {activeMode === 'chat' && (
        <div style={bubbleStyle}>
          <h3 style={{ color: '#00ff88', marginTop: 0, marginBottom: '15px' }}>
            💬 AI Chat Assistant
          </h3>
          
          <div style={{
            height: '400px',
            overflowY: 'auto',
            padding: '20px',
            backgroundColor: '#0a1a0a',
            borderRadius: '16px',
            marginBottom: '15px'
          }}>
            {chatHistory.length === 0 && (
              <p style={{ textAlign: 'center', color: '#4a8a4a', padding: '50px' }}>
                💡 Start chatting! Type a message or use "Sign to Chat"
              </p>
            )}
            {chatHistory.map((msg, idx) => (
              <div
                key={idx}
                style={{
                  textAlign: msg.role === 'user' ? 'right' : 'left',
                  marginBottom: '15px'
                }}
              >
                <span style={{
                  display: 'inline-block',
                  padding: '12px 20px',
                  borderRadius: '20px',
                  backgroundColor: msg.role === 'user' ? '#00ff88' : '#2a4a2a',
                  color: msg.role === 'user' ? '#0a1a0a' : '#ffffff',
                  maxWidth: '70%',
                  boxShadow: '0 2px 10px rgba(0,255,136,0.2)'
                }}>
                  {msg.content}
                </span>
              </div>
            ))}
          </div>
          
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendChatMessage()}
              placeholder="Type your message..."
              style={{
                flex: 1,
                padding: '14px',
                backgroundColor: '#0a1a0a',
                border: '1px solid rgba(0,255,136,0.3)',
                borderRadius: '12px',
                fontSize: '16px',
                color: '#00ff88'
              }}
            />
            <button onClick={sendChatMessage} style={primaryButton}>
              Send
            </button>
            <button
              onClick={signToChat}
              disabled={!isCameraOn}
              style={{
                ...secondaryButton,
                opacity: !isCameraOn ? 0.5 : 1
              }}
            >
              ✋ Sign to Chat
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TranslatorContent;