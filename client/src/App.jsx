import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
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
import OverlayMapPick from './pages/OverlayMapPick';
import ControlMapPick from './pages/ControlMapPick';
import OverlayMapBan from './pages/OverlayMapBan';
import ControlMapBan from './pages/ControlMapBan';
import OverlaySkirmish from './pages/OverlaySkirmish';
import ControlSkirmish from './pages/ControlSkirmish';

function Shell({ children }) {
  return (
    <div className="app">
      <aside className="sidebar">
        <h1>VAL Overlay Studio</h1>
        <NavLink to="/workspace" end className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>Control</NavLink>
        <NavLink to="/overlays" end className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>Overlay</NavLink>
        <NavLink to="/teams" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>Teams</NavLink>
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
          <Route path="/overlay/map-pick" element={<div className="bd-route"><OverlayMapPick /></div>} />
          <Route path="/control/map-pick" element={<ControlMapPick />} />
          <Route path="/overlay/mapban" element={<div className="mb-route"><OverlayMapBan /></div>} />
          <Route path="/mapban" element={<Navigate to="/overlay/mapban" replace />} />
          <Route path="/control/mapban" element={<ControlMapBan />} />
          <Route path="/overlay/skirmish" element={<div className="sk-route"><OverlaySkirmish /></div>} />
          <Route path="/overlay/skirmish/cleanfeed" element={<div className="sk-route"><OverlaySkirmish cleanFeed /></div>} />
          <Route path="/control/skirmish" element={<ControlSkirmish />} />
          <Route path="/control/breakdown" element={<BreakdownPanel />} />
          <Route path="/workspace" element={<Shell><Workspace view="control" /></Shell>} />
          <Route path="/overlays" element={<Shell><Workspace view="overlay" /></Shell>} />
          <Route path="/teams" element={<Shell><Teams /></Shell>} />
          <Route path="/leagues" element={<Shell><Leagues /></Shell>} />
          <Route path="/test" element={<Shell><Test /></Shell>} />
          <Route path="/*" element={<Shell><Workspace view="control" /></Shell>} />
        </Routes>
      </BrowserRouter>
    </SettingsProvider>
  );
}
