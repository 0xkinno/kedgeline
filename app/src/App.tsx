import { lazy, Suspense, useEffect, useState } from 'react';
import { motion, useScroll, useSpring, useReducedMotion } from 'motion/react';
import { Nav } from './components/Nav';
import { Footer } from './components/Footer';
import { Tour } from './components/Tour';
import { useRoute } from './lib/route';
import { useLang } from './i18n';
import { WalletProvider } from './lib/wallet';
import Landing from './pages/Landing';
const Voyage = lazy(() => import('./pages/Voyage'));
const Fleet = lazy(() => import('./pages/Fleet'));
const Berth = lazy(() => import('./pages/Berth'));
const Family = lazy(() => import('./pages/Family'));
const Chip = lazy(() => import('./pages/Chip'));
const Proof = lazy(() => import('./pages/Proof'));
const Cases = lazy(() => import('./pages/Cases'));
const Statement = lazy(() => import('./pages/Statement'));
const Docs = lazy(() => import('./pages/Docs'));

function Router() {
  const { parts } = useRoute();
  const [a, b, c] = parts;
  const num = (s?: string) => Math.max(0, parseInt(s ?? '0', 10) || 0);
  switch (a) {
    case undefined: return <Landing />;
    case 'voyage': return <Voyage />;
    case 'fleet': return <Fleet />;
    case 'berth': return <Berth vessel={b ?? '1'} index={num(c)} />;
    case 'family': return <Family vessel={b ?? '1'} index={num(c)} />;
    case 'statement': return <Statement vessel={b ?? '1'} index={num(c)} />;
    case 'chip': return <Chip />;
    case 'proof': return <Proof />;
    case 'cases': return <Cases />;
    case 'docs': return <Docs />;
    default: return <main id="main" className="mx-auto max-w-[760px] px-5 pb-24 pt-36"><h1 className="mb-3 text-[44px]">Page not found</h1><p className="mb-6">There is no page at this address.</p><a className="btn btn-flare" href="#/">Back to the start</a></main>;
  }
}

function Progress() {
  const { scrollYProgress } = useScroll();
  const x = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.3 });
  return <motion.div aria-hidden className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-flare" style={{ scaleX: x }} />;
}

export default function App() {
  useLang();
  const [tour, setTour] = useState(false);
  const { q, parts } = useRoute();
  const reduce = useReducedMotion();
  const params = new URLSearchParams(window.location.hash.split('?')[1] ?? window.location.search);
  const render = params.get('render') === '1' || new URLSearchParams(window.location.search).get('render') === '1';
  useEffect(() => { const s = new URLSearchParams(window.location.search); if (s.get('tour') === '1' || q.get('tour') === '1') setTour(true); }, [q]);
  return (
    <WalletProvider>
      <Progress />
      <Nav onTour={() => setTour(true)} />
      <Suspense fallback={<main id="main" className="mx-auto max-w-[760px] px-5 pb-24 pt-36"><p role="status">Loading…</p></main>}><motion.div key={parts.join('/')} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}><Router /></motion.div></Suspense>
      <Footer />
      <Tour open={tour} onClose={() => setTour(false)} auto={render} />
    </WalletProvider>
  );
}
