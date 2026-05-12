import React, { useRef, useState, useEffect } from 'react';

const Translator: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [translationResult, setTranslationResult] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<{role: string, content: string}[]>([]);
  const [activeMode, setActiveMode] = useState<'translate' | 'chat'>('translate');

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
    backgroundColor: '#2d4a2d',
    borderRadius: '20px',
    padding: '20px',
    boxShadow: '0 8px 20px rgba(0,0,0,0.25)',
    marginBottom: '20px'
  };

  const buttonStyle = {
    padding: '12px 24px',
    margin: '8px',
    border: 'none',
    borderRadius: '12px',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
    transition: 'all 0.2s',
    boxShadow: '0 4px 10px rgba(0,0,0,0.2)'
  };

  const primaryButton = {
    ...buttonStyle,
    backgroundColor: '#1a2a1a',
    color: 'white'
  };

  const secondaryButton = {
    ...buttonStyle,
    backgroundColor: '#4a6a4a',
    color: 'white'
  };

  const dangerButton = {
    ...buttonStyle,
    backgroundColor: '#8b3a3a',
    color: 'white'
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#1a2a1a',
      padding: '30px',
      fontFamily: 'Arial, sans-serif'
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <h1 style={{ color: '#ffffff', fontSize: '32px', margin: 0 }}>
            🇳🇬 Nigerian Sign Language Translator
          </h1>
          <p style={{ color: '#c8e6c8', marginTop: '8px' }}>
            Sign to Text • Text to Speech • AI Chatbot
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginBottom: '30px' }}>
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

        <div style={bubbleStyle}>
          <h3 style={{ color: '#ffffff', marginTop: 0, marginBottom: '15px' }}>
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
                border: '3px solid #4a6a4a',
                backgroundColor: '#0d1a0d'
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

        {activeMode === 'translate' && (
          <div style={bubbleStyle}>
            <h3 style={{ color: '#ffffff', marginTop: 0, marginBottom: '15px' }}>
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
                padding: '20px',
                backgroundColor: '#4a6a4a',
                borderRadius: '16px',
                fontSize: '24px',
                fontWeight: 'bold',
                color: '#ffffff',
                minHeight: '80px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {translationResult || '🤟 Waiting for sign...'}
              </div>
            </div>
          </div>
        )}

        {activeMode === 'chat' && (
          <div style={bubbleStyle}>
            <h3 style={{ color: '#ffffff', marginTop: 0, marginBottom: '15px' }}>
              💬 AI Chat Assistant
            </h3>
            
            <div style={{
              height: '350px',
              overflowY: 'auto',
              padding: '15px',
              backgroundColor: '#0d1a0d',
              borderRadius: '16px',
              marginBottom: '15px'
            }}>
              {chatHistory.length === 0 && (
                <p style={{ textAlign: 'center', color: '#8aa88a', padding: '40px' }}>
                  💡 Start chatting! Type a message or use "Sign to Chat"
                </p>
              )}
              {chatHistory.map((msg, idx) => (
                <div
                  key={idx}
                  style={{
                    textAlign: msg.role === 'user' ? 'right' : 'left',
                    marginBottom: '12px'
                  }}
                >
                  <span style={{
                    display: 'inline-block',
                    padding: '12px 18px',
                    borderRadius: '20px',
                    backgroundColor: msg.role === 'user' ? '#2d4a2d' : '#4a6a4a',
                    color: '#ffffff',
                    maxWidth: '70%',
                    boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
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
                  backgroundColor: '#ffffff',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '16px',
                  minWidth: '150px'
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
    </div>
  );
};

export default Translator;