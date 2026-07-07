import { serve } from 'bun';
import index from './src/index.html';

// hostname must be 127.0.0.1 explicitly: Spotify's registered redirect URI
// uses that address, and Bun's default binding is IPv6 [::1] only — which
// would leave http://127.0.0.1:3000 unreachable.
const server = serve({
  hostname: '127.0.0.1',
  port: 3000,
  routes: {
    // Serve the app for every path — react-router handles the rest client-side
    '/*': index,
  },
  development: process.env.NODE_ENV !== 'production' && {
    hmr: true,
    // Echo browser console logs to this terminal
    console: true,
  },
});

console.log(`Dev server running at ${server.url}`);
