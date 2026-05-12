import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please enter both email and password');
      return;
    }

    if (email && password) {
      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('userEmail', email);
      navigate('/translator');
    } else {
      setError('Invalid credentials');
    }
  };

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      backgroundColor: '#0a1a0a',
      margin: 0,
      padding: '20px',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Animated neon background effect */}
      <div style={{
        position: 'absolute',
        width: '200%',
        height: '200%',
        background: 'radial-gradient(circle, rgba(0,255,136,0.05) 0%, rgba(0,0,0,0) 70%)',
        animation: 'pulse 4s ease-in-out infinite'
      }} />
      
      <div style={{
        backgroundColor: '#1a2a1a',
        padding: '45px',
        borderRadius: '24px',
        boxShadow: '0 0 40px rgba(0,255,136,0.3), 0 10px 30px rgba(0,0,0,0.5)',
        width: '100%',
        maxWidth: '440px',
        border: '1px solid rgba(0,255,136,0.3)',
        position: 'relative',
        zIndex: 1
      }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{
            fontSize: '64px',
            marginBottom: '15px',
            filter: 'drop-shadow(0 0 10px rgba(0,255,136,0.5))'
          }}>
            🇳🇬
          </div>
          <h1 style={{ 
            margin: '0 0 8px', 
            color: '#00ff88', 
            fontSize: '32px',
            textShadow: '0 0 15px rgba(0,255,136,0.5)'
          }}>
            DeafConnect
          </h1>
          <p style={{ color: '#8aa88a', margin: 0, fontSize: '14px' }}>
            Nigerian Sign Language Translator Pro
          </p>
        </div>
        
        {error && (
          <div style={{
            backgroundColor: 'rgba(139,58,58,0.2)',
            color: '#ff8888',
            padding: '12px',
            borderRadius: '12px',
            marginBottom: '20px',
            textAlign: 'center',
            fontSize: '14px',
            border: '1px solid rgba(139,58,58,0.3)'
          }}>
            {error}
          </div>
        )}
        
        <form onSubmit={handleLogin}>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', color: '#00ff88', fontWeight: '500' }}>
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                width: '100%',
                padding: '14px',
                backgroundColor: '#0a1a0a',
                border: '1px solid rgba(0,255,136,0.3)',
                borderRadius: '12px',
                fontSize: '16px',
                boxSizing: 'border-box',
                color: '#00ff88'
              }}
              placeholder="you@example.com"
              required
            />
          </div>
          
          <div style={{ marginBottom: '28px' }}>
            <label style={{ display: 'block', marginBottom: '8px', color: '#00ff88', fontWeight: '500' }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                width: '100%',
                padding: '14px',
                backgroundColor: '#0a1a0a',
                border: '1px solid rgba(0,255,136,0.3)',
                borderRadius: '12px',
                fontSize: '16px',
                boxSizing: 'border-box',
                color: '#00ff88'
              }}
              placeholder="Enter your password"
              required
            />
          </div>
          
          <button
            type="submit"
            style={{
              width: '100%',
              padding: '14px',
              backgroundColor: '#00ff88',
              color: '#0a1a0a',
              border: 'none',
              borderRadius: '12px',
              fontSize: '18px',
              fontWeight: 'bold',
              cursor: 'pointer',
              transition: 'all 0.2s',
              boxShadow: '0 0 20px rgba(0,255,136,0.3)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 0 30px rgba(0,255,136,0.5)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 0 20px rgba(0,255,136,0.3)';
            }}
          >
            Sign In
          </button>
        </form>
        
        <p style={{ textAlign: 'center', marginTop: '25px', color: '#4a8a4a', fontSize: '12px' }}>
          Demo: Use any email and password
        </p>
      </div>
    </div>
  );
};

export default Login;