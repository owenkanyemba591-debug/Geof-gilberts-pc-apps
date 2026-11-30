import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import Home from './pages/Home';
import LifePlan from './pages/LifePlan';
import Timetable from './pages/Timetable';
import DailyMissions from './pages/DailyMissions';
import Principles from './pages/Principles';
import KnowledgeLab from './pages/KnowledgeLab';
import InnovationLab from './pages/InnovationLab';
import Finance from './pages/Finance';
import Projects from './pages/Projects';
import Journal from './pages/Journal';
import AIAdviser from './pages/AIAdviser';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Wisdom from './pages/Wisdom';
import Decisions from './pages/Decisions';
import { useStore } from './store';
import { NavigationContext } from './navigation';

const pages = [
  { id: 'home', component: Home },
  { id: 'lifeplan', component: LifePlan },
  { id: 'timetable', component: Timetable },
  { id: 'missions', component: DailyMissions },
  { id: 'principles', component: Principles },
  { id: 'knowledge', component: KnowledgeLab },
  { id: 'innovation', component: InnovationLab },
  { id: 'finance', component: Finance },
  { id: 'projects', component: Projects },
  { id: 'journal', component: Journal },
  { id: 'ai', component: AIAdviser },
  { id: 'wisdom', component: Wisdom },
  { id: 'decisions', component: Decisions },
  { id: 'reports', component: Reports },
  { id: 'settings', component: Settings },
];

function App() {
  const [activePage, setActivePage] = useState('home');
  const { loadAll } = useStore();

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const currentPage = pages.find((p) => p.id === activePage) || pages[0];
  const PageComponent = currentPage.component;

  return (
    <NavigationContext.Provider value={setActivePage}>
      <Layout activePage={activePage} onNavigate={setActivePage}>
        <PageComponent />
      </Layout>
    </NavigationContext.Provider>
  );
}

export default App;
