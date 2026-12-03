import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { VisionProvider } from './modules/ai/VisionContext.jsx';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AccessibilityProvider>
        <VisionProvider>
          <App />
        </VisionProvider>
      </AccessibilityProvider>
    </BrowserRouter>
  </StrictMode>
);
