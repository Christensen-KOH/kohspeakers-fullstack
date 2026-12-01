import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Games from './pages/Games';
import GamePlayer from './pages/GamePlayer';
import Resources from './pages/Resources';
import About from './pages/About';
import Book from './pages/Book';
import Contact from './pages/Contact';
import NotFound from './pages/NotFound';
const Admin = lazy(() => import('./pages/Admin'));

const TITLES: Record<string, string> = {
  '/': 'KOH Speakers',
  '/games': 'Games Arcade | KOH Speakers',
  '/resources': 'Teaching Resources | KOH Speakers',
  '/about': 'About | KOH Speakers',
  '/book': 'Book a Lesson | KOH Speakers',
  '/contact': 'Contact | KOH Speakers',
  '/admin': 'Teacher Studio | KOH Speakers',
};

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = TITLES[pathname] ?? 'KOH Speakers';
  }, [pathname]);

  return (
    <Routes>
      {/* The full-screen player lives outside the site chrome */}
      <Route path="/games/:gameId" element={<GamePlayer section="games" />} />
      <Route path="/resources/:gameId" element={<GamePlayer section="resources" />} />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="games" element={<Games />} />
        <Route path="resources" element={<Resources />} />
        <Route path="about" element={<About />} />
        <Route path="book" element={<Book />} />
        <Route path="contact" element={<Contact />} />
        <Route
          path="admin"
          element={
            <Suspense fallback={<p className="center muted">Loading…</p>}>
              <Admin />
            </Suspense>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
