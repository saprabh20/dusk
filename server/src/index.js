import app from './app.js';
import { env } from './config/env.js';

app.listen(env.port, () => {
  console.log(`Dusk API listening on port ${env.port}`);
});
