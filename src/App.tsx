
import React, { useState, useEffect } from 'react';
import { supabase } from './services/supabaseClient';
import MainSite from './pages/MainSite';
import AdminArea from './AdminArea';
import AdminLogin from './pages/AdminLogin';

const App: React.FC = () => {
  const [view, setView] = useState<'public' | 'admin'>('public');
  const [session, setSession] = useState<any>(null);

  useEffect(() => {
    const initSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        setSession(session);
      } catch (err) {
        console.error("Supabase session check failed:", err);
        setSession(null);
      }
    };

    initSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      setSession(null);
      setView('public');
    } catch (err) {
      console.error("Logout failed", err);
      setView('public');
    }
  };

  if (view === 'admin') {
    if (!session) {
      return <AdminLogin onBack={() => setView('public')} />;
    }
    return <AdminArea onBackToSite={() => setView('public')} onLogout={handleLogout} />;
  }

  return <MainSite onGoToAdmin={() => setView('admin')} isAuthenticated={!!session} onLogout={handleLogout} />;
};

export default App;
