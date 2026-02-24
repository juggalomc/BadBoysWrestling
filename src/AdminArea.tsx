
import React, { useState } from 'react';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import RosterPage from './pages/RosterPage';
import EventsPage from './pages/EventsPage';
import MovesPage from './pages/MovesPage';
import SettingsPage from './pages/SettingsPage';
import ChampionshipsPage from './pages/ChampionshipsPage';
import TournamentsPage from './pages/TournamentsPage';
import MatchesPage from './pages/MatchesPage';
import MarketingPage from './pages/MarketingPage';
import SimulatorPage from './pages/SimulatorPage';
import TeamsFactionsPage from './pages/TeamsFactionsPage';
import StorylinesPage from './pages/StorylinesPage';
import NewsPage from './pages/NewsPage';

interface AdminAreaProps {
  onBackToSite: () => void;
  onLogout: () => void;
}

const AdminArea: React.FC<AdminAreaProps> = ({ onBackToSite, onLogout }) => {
  const [currentPage, setCurrentPage] = useState('dashboard');

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard onNavigate={setCurrentPage} />;
      case 'roster':
        return <RosterPage />;
      case 'teams':
        return <TeamsFactionsPage />;
      case 'storylines':
        return <StorylinesPage />;
      case 'simulator':
        return <SimulatorPage />;
      case 'moves':
        return <MovesPage />;
      case 'events':
        return <EventsPage />;
      case 'matches':
        return <MatchesPage />;
      case 'championships':
        return <ChampionshipsPage />;
      case 'tournaments':
        return <TournamentsPage />;
      case 'marketing':
        return <MarketingPage />;
      case 'news':
        return <NewsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <Dashboard onNavigate={setCurrentPage} />;
    }
  };

  return (
    <Layout activePage={currentPage} onNavigate={setCurrentPage} onBackToSite={onBackToSite} onLogout={onLogout}>
      {renderPage()}
    </Layout>
  );
};

export default AdminArea;
