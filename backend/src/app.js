import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import routes from './routes/index.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();

// Di Railway, API berada di belakang proxy. Tanpa ini, rate limit membaca IP proxy.
// Hanya aktif di production supaya header X-Forwarded-For palsu tidak dipercaya saat lokal.
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.use(helmet());
app.use(
  cors({
    origin: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((o) => o.trim()),
  }),
);
app.use(express.json({ limit: '100kb' }));

app.use(routes);

// Harus paling akhir
app.use(notFound);
app.use(errorHandler);

export default app;
