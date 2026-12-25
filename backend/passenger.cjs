// cPanel Phusion Passenger CommonJS shim for ESM entrypoint
import('./dist/server.js').catch((err) => {
  console.error('Failed to start AliBangla backend via Passenger:', err);
  process.exit(1);
});
