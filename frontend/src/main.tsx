import { createRoot } from 'react-dom/client';
import './styles/app.css';
import './styles/display.css';
import { App } from './App';
import { pickStorage } from './storage';

async function start() {
  const storage = await pickStorage();
  const initialData = await storage.load();
  createRoot(document.getElementById('app')!).render(<App storage={storage} initialData={initialData} />);
}

start();
