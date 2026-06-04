import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { setupAPIInterceptor } from './lib/apiInterceptor.ts';

// Initialize the API Interceptor to support Vercel static deployments
setupAPIInterceptor().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
