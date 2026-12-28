import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import router from './router/index.js';
import { saatTidakSah } from './services/api.js';
import { auth } from './services/auth.js';
import './assets/style.css';

// Respons 401 dari mana pun: keluarkan user dan arahkan ke /login
saatTidakSah(() => {
  auth.keluar();
  const { pathname, search } = router.state.location;
  if (pathname !== '/login') {
    router.navigate(`/login?${new URLSearchParams({ dari: pathname + search, sesi: 'habis' })}`);
  }
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
