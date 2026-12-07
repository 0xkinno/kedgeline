import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import App from './App';
import { startDomTranslator } from './i18n/dom';
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
startDomTranslator();
