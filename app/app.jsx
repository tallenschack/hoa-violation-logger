'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';


const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);



export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [violations, setViolations] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        setUser(data.user);
        await fetchViolations(data.user.id);
      }
    } catch (err) {
      console.error('Auth check failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchViolations = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('violations')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setViolations(data || []);
    } catch (err) {
      console.error('Error fetching violations:', err);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      setUser(data.user);
      setEmail('');
      setPassword('');
    } catch (err) {
      setAuthError(err.message);
    }
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      setUser(data.user);
      setEmail('');
      setPassword('');
      await fetchViolations(data.user.id);
    } catch (err) {
      setAuthError(err.message);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setViolations([]);
  };

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onload = (event) => {
        setPreview(event.target?.result);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!file) return;

    setAnalyzing(true);
    try {
      const bytes = await file.arrayBuffer();
      const base64 = Buffer.from(bytes).toString('base64');
      const mimeType = file.type || 'image/jpeg';

      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: base64,
          mimeType: mimeType,
          userId: user.id,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setViolations([data.violation, ...violations]);
      setFile(null);
      setPreview(null);
      setShowForm(false);
    } catch (err) {
      alert('Error analyzing image: ' + err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity?.toLowerCase()) {
      case 'high':
        return '#ff3b30';
      case 'medium':
        return '#ff9500';
      case 'low':
        return '#34c759';
      default:
        return '#888';
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'linear-gradient(135deg, #0f0f0f 0%, #1a1a1a 100%)' }}>
        <div style={{ width: 40, height: 40, border: '3px solid #333', borderTop: '3px solid #00d4ff', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <p style={{ color: '#888', marginTop: 20 }}>Loading...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!user) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'linear-gradient(135deg, #0f0f0f 0%, #1a1a1a 100%)', padding: 20 }}>
        <div style={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: 12, padding: 40, maxWidth: 400, width: '100%', boxShadow: '0 10px 40px rgba(0, 0, 0, 0.5)' }}>
          <div style={{ textAlign: 'center', marginBottom: 30 }}>
            <h1 style={{ fontSize: 24, marginBottom: 8, color: '#00d4ff', margin: 0 }}>HOA Violation Logger</h1>
            <p style={{ color: '#888', fontSize: 14 }}>Document violations. Instantly.</p>
          </div>

          <form onSubmit={isSignUp ? handleSignUp : handleSignIn} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label style={{ fontSize: 14, color: '#aaa', fontWeight: 500 }}>Email</label>
              <input
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{ padding: 12, background: '#0f0f0f', border: '1px solid #333', borderRadius: 6, color: '#fff', fontSize: 14 }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label style={{ fontSize: 14, color: '#aaa', fontWeight: 500 }}>Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{ padding: 12, background: '#0f0f0f', border: '1px solid #333', borderRadius: 6, color: '#fff', fontSize: 14 }}
              />
            </div>

            {authError && <div style={{ padding: 12, background: 'rgba(255, 59, 48, 0.1)', border: '1px solid #ff3b30', borderRadius: 6, color: '#ff6b6b', fontSize: 13, textAlign: 'center' }}>{authError}</div>}

            <button type="submit" style={{ padding: 12, background: '#00d4ff', color: '#000', borderRadius: 6, fontWeight: 600, fontSize: 14, border: 'none', cursor: 'pointer', marginTop: 10 }}>
              {isSignUp ? 'Sign Up' : 'Sign In'}
            </button>
          </form>

          <div style={{ textAlign: 'center', fontSize: 13, color: '#666', marginTop: 20 }}>
            {isSignUp ? "Already have an account?" : "Don't have an account?"}
            <button
              type="button"
              onClick={() => setIsSignUp(!isSignUp)}
              style={{ background: 'none', color: '#00d4ff', padding: 0, marginLeft: 4, cursor: 'pointer', textDecoration: 'underline', fontSize: 13, border: 'none' }}
            >
              {isSignUp ? 'Sign In' : 'Sign Up'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'linear-gradient(135deg, #0f0f0f 0%, #1a1a1a 100%)' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 40px', borderBottom: '1px solid #333', background: 'rgba(15, 15, 15, 0.8)', backdropFilter: 'blur(10px)' }}>
        <h1 style={{ fontSize: 24, color: '#00d4ff', margin: 0 }}>HOA Violation Logger</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <span style={{ color: '#888', fontSize: 14 }}>{user.email}</span>
          <button onClick={handleLogout} style={{ padding: '8px 16px', background: 'transparent', border: '1px solid #444', color: '#aaa', borderRadius: 6, fontSize: 13, cursor: 'pointer' }}>
            Logout
          </button>
        </div>
      </header>

      <main style={{ flex: 1, overflowY: 'auto', padding: 40 }}>
        {!showForm ? (
          <div style={{ maxWidth: 1200, margin: '0 auto', width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 30, gap: 20 }}>
              <div>
                <h2 style={{ fontSize: 28, margin: '0 0 8px 0', color: '#fff' }}>Recent Violations</h2>
                <p style={{ color: '#888', fontSize: 14, margin: 0 }}>{violations.length} violation{violations.length !== 1 ? 's' : ''} logged</p>
              </div>
              <button
                onClick={() => setShowForm(true)}
                style={{ padding: '12px 24px', background: 'linear-gradient(135deg, #00d4ff 0%, #0099cc 100%)', color: '#000', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: 14, cursor: 'pointer', whiteSpace: 'nowrap' }}
              >
                + New Violation
              </button>
            </div>

            {violations.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 20px', background: 'rgba(26, 26, 26, 0.5)', border: '1px dashed #333', borderRadius: 8 }}>
                <p style={{ color: '#888', fontSize: 16, marginBottom: 20 }}>No violations logged yet</p>
                <button
                  onClick={() => setShowForm(true)}
                  style={{ padding: '12px 24px', background: 'linear-gradient(135deg, #00d4ff 0%, #0099cc 100%)', color: '#000', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: 14, cursor: 'pointer' }}
                >
                  Take Your First Photo
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {violations.map((violation) => (
                  <div key={violation.id} style={{ background: 'rgba(26, 26, 26, 0.8)', border: '1px solid #333', borderRadius: 8, overflow: 'hidden' }}>
                    <div
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 16, cursor: 'pointer', background: expandedId === violation.id ? 'rgba(0, 212, 255, 0.03)' : 'transparent' }}
                      onClick={() => setExpandedId(expandedId === violation.id ? null : violation.id)}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                          <div style={{ padding: '4px 10px', borderRadius: 4, fontSize: 12, fontWeight: 600, color: '#fff', backgroundColor: getSeverityColor(violation.analysis?.overallSeverity), minWidth: 60, textAlign: 'center' }}>
                            {violation.analysis?.overallSeverity || 'Unknown'}
                          </div>
                          <h3 style={{ margin: 0, fontSize: 16, color: '#fff', flex: 1 }}>{violation.analysis?.summary || 'Violation Detected'}</h3>
                        </div>
                        <p style={{ margin: 0, fontSize: 12, color: '#666' }}>{formatDate(violation.created_at)}</p>
                      </div>
                      <div style={{ color: '#666', fontSize: 12, marginLeft: 16 }}>{expandedId === violation.id ? '▼' : '▶'}</div>
                    </div>

                    {expandedId === violation.id && (
                      <div style={{ background: 'rgba(15, 15, 15, 0.5)', borderTop: '1px solid #333', padding: 20 }}>
                        {violation.image_data && (
                          <div style={{ marginBottom: 20, borderRadius: 6, overflow: 'hidden', background: '#0f0f0f' }}>
                            <img
                              src={`data:${violation.mime_type};base64,${violation.image_data}`}
                              alt="Violation"
                              style={{ width: '100%', maxHeight: 400, objectFit: 'cover', display: 'block' }}
                            />
                          </div>
                        )}

                        {violation.analysis?.violations && violation.analysis.violations.length > 0 ? (
                          <div>
                            <h4 style={{ margin: '0 0 12px 0', fontSize: 14, color: '#aaa', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Violations Found:</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                              {violation.analysis.violations.map((v, idx) => (
                                <div key={idx} style={{ background: 'rgba(0, 212, 255, 0.03)', border: '1px solid rgba(0, 212, 255, 0.1)', borderRadius: 6, padding: 12 }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                    <span style={{ fontWeight: 600, color: '#00d4ff', fontSize: 13 }}>{v.category}</span>
                                    <span style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', color: getSeverityColor(v.severity) }}>{v.severity}</span>
                                  </div>
                                  <p style={{ margin: '8px 0', fontSize: 13, color: '#ccc', lineHeight: 1.5 }}>{v.description}</p>
                                  <div style={{ background: 'rgba(0, 0, 0, 0.3)', padding: 8, borderRadius: 4, fontSize: 12, color: '#aaa', borderLeft: '2px solid #00d4ff' }}>
                                    <strong style={{ color: '#fff' }}>Recommended Action:</strong> {v.recommendation}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div style={{ textAlign: 'center', padding: 20, color: '#666', fontSize: 14 }}>No violations detected in this image</div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0, 0, 0, 0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
            <div style={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: 12, padding: 40, maxWidth: 500, width: '100%', boxShadow: '0 20px 60px rgba(0, 0, 0, 0.7)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 }}>
                <h2 style={{ margin: 0, fontSize: 24, color: '#fff' }}>New Violation</h2>
                <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: '#888', fontSize: 28, cursor: 'pointer', lineHeight: 1 }}>
                  ×
                </button>
              </div>

              <form onSubmit={handleAnalyze} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div>
                  {preview ? (
                    <div style={{ position: 'relative', borderRadius: 8, overflow: 'hidden', aspectRatio: '4/3', background: '#0f0f0f' }}>
                      <img src={preview} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <button
                        type="button"
                        onClick={() => document.getElementById('fileInput').click()}
                        style={{ position: 'absolute', bottom: 10, right: 10, padding: '8px 16px', background: 'rgba(0, 0, 0, 0.8)', color: '#00d4ff', border: '1px solid #00d4ff', borderRadius: 6, fontSize: 12, cursor: 'pointer' }}
                      >
                        Change Photo
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => document.getElementById('fileInput').click()}
                      style={{ width: '100%', padding: '40px 20px', background: 'rgba(0, 212, 255, 0.05)', border: '2px dashed #00d4ff', borderRadius: 8, color: '#888', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, fontSize: 14 }}
                    >
                      <div style={{ fontSize: 32 }}>📷</div>
                      <div>Click to upload photo</div>
                      <div style={{ fontSize: 12, color: '#666' }}>or drag and drop</div>
                    </button>
                  )}
                  <input id="fileInput" type="file" accept="image/*" onChange={handleFileSelect} style={{ display: 'none' }} />
                </div>

                <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 20 }}>
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    style={{ padding: '10px 20px', background: 'transparent', border: '1px solid #444', color: '#aaa', borderRadius: 6, fontSize: 14, fontWeight: 500, cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!file || analyzing}
                    style={{ padding: '10px 20px', background: 'linear-gradient(135deg, #00d4ff 0%, #0099cc 100%)', color: '#000', border: 'none', borderRadius: 6, fontSize: 14, fontWeight: 600, cursor: 'pointer', opacity: !file || analyzing ? 0.5 : 1 }}
                  >
                    {analyzing ? 'Analyzing...' : 'Analyze Photo'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>

      <style>{`
        * { margin: 0; padding: 0; box-sizing: border-box; }
        html, body { width: 100%; height: 100%; background: #0f0f0f; color: #ffffff; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; }
        body { line-height: 1.6; }
        button { cursor: pointer; font-family: inherit; font-size: inherit; }
        input { font-family: inherit; }
        ::-webkit-scrollbar { width: 8px; }
        ::-webkit-scrollbar-track { background: #1a1a1a; }
        ::-webkit-scrollbar-thumb { background: #444; border-radius: 4px; }
      `}</style>
    </div>
  );
}