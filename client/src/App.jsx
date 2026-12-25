import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { SettingsProvider } from './context/SettingsContext';
import Workspace from './pages/Workspace';
import Teams from './pages/Teams';
import Leagues from './pages/Leagues';
import Test from './pages/Test';
import ControlAgentSelect from './pages/ControlAgentSelect';
import OverlayAgentSelect from './pages/OverlayAgentSelect';
import BreakdownPanel from './pages/BreakdownPanel';
import OverlayTeamBreakdown from './pages/OverlayTeamBreakdown';
import OverlayMapBreakdown from './pages/OverlayMapBreakdown';

function Shell({ children }) {
  return (
    <div className="app">
      <aside className="sidebar">
        <h1>VAL Overlay Studio</h1>
        <NavLink to="/workspace" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>Overlays</NavLink>
        <NavLink to="/teams" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>Teams</NavLink>
        <NavLink to="/test" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>Test</NavLink>
        <NavLink to="/control/breakdown" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>Breakdown Panel</NavLink>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/overlay/agent-select" element={<div className="as-overlay-route"><OverlayAgentSelect /></div>} />
          <Route path="/control/agent-select" element={<ControlAgentSelect />} />
          <Route path="/overlay/team-breakdown" element={<div className="bd-route"><OverlayTeamBreakdown /></div>} />
          <Route path="/overlay/map-breakdown" element={<div className="bd-route"><OverlayMapBreakdown /></div>} />
          <Route path="/control/breakdown" element={<BreakdownPanel />} />
          <Route path="/workspace" element={<Shell><Workspace /></Shell>} />
          <Route path="/teams" element={<Shell><Teams /></Shell>} />
          <Route path="/leagues" element={<Shell><Leagues /></Shell>} />
          <Route path="/test" element={<Shell><Test /></Shell>} />
          <Route path="/*" element={<Shell><Workspace /></Shell>} />
        </Routes>
      </BrowserRouter>
    </SettingsProvider>
  );
}
