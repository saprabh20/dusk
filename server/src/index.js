import app from './app.js';
import { env } from './config/env.js';

app.listen(env.port, () => {
  console.log(`np-task-board API listening on port ${env.port}`);
});
