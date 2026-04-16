import { join } from 'node:path';
import { Eta } from 'eta';
import { ROOT } from '../config.js';

const eta = new Eta({ views: join(ROOT, 'src/web/views'), cache: false });

export function renderPage(name, data = {}) {
  const body = eta.render(name, data);
  return eta.render('layout', { ...data, body });
}
