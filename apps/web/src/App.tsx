import { NavLink, Navigate, Route, Routes } from 'react-router';
import { APP_NAME } from '@pixelops/shared';
import { PlanPage } from './pages/PlanPage.tsx';
import { ProjectsPage } from './pages/ProjectsPage.tsx';
import { ProjectDetailPage } from './pages/ProjectDetailPage.tsx';
import { WorkersPage } from './pages/WorkersPage.tsx';
import s from './ui/layout.module.css';

const NAV = [
  { to: '/planificacion', label: 'Planificación' },
  { to: '/proyectos', label: 'Proyectos' },
  { to: '/equipo', label: 'Equipo' },
];

export function App() {
  return (
    <div className={s.app}>
      <header className={s.topbar}>
        <span className={s.logo}>{APP_NAME}</span>
        <nav className={s.nav}>
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) => (isActive ? `${s.navLink} ${s.active}` : s.navLink)}
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className={s.main}>
        <Routes>
          <Route path="/" element={<Navigate to="/planificacion" replace />} />
          <Route path="/planificacion" element={<PlanPage />} />
          <Route path="/proyectos" element={<ProjectsPage />} />
          <Route path="/proyectos/:id" element={<ProjectDetailPage />} />
          <Route path="/equipo" element={<WorkersPage />} />
          <Route path="*" element={<Navigate to="/planificacion" replace />} />
        </Routes>
      </main>
    </div>
  );
}
