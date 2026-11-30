import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { apiRouter } from './routes/api.js';

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.use('/api', apiRouter);

app.listen(PORT, () => {
  console.log(`PingPong backend listening on http://localhost:${PORT}`);
});
