import { buildAuthorizeUrl, completeAuth, clearTokens, hasTokens } from '../../yahoo/client.js';
import { log } from '../../util/logger.js';

export function registerAuthRoutes(app) {
  app.get('/auth/yahoo', async (req, reply) => {
    const url = buildAuthorizeUrl();
    reply.redirect(url);
  });

  app.get('/auth/callback', async (req, reply) => {
    if (req.query?.error) {
      log.error('yahoo auth denied', { error: req.query.error });
      return reply.redirect('/?flash=authfailed');
    }
    try {
      await completeAuth(req);
    } catch (err) {
      log.error('yahoo auth exchange failed', { error: err.message });
      return reply.redirect('/?flash=authfailed');
    }
    reply.redirect('/?flash=authed');
  });

  app.post('/auth/signout', async (req, reply) => {
    clearTokens();
    reply.redirect('/?flash=signedout');
  });

  app.get('/api/auth/status', async () => ({ hasTokens: hasTokens() }));
}
