const configuredApiServer = process.env.API_SERVER_URL;

if (!configuredApiServer) {
  console.error('Set API_SERVER_URL to the deployed HTTPS API origin before building the Windows installer.');
  process.exit(1);
}

let apiUrl;
try {
  apiUrl = new URL(configuredApiServer.includes('://') ? configuredApiServer : `https://${configuredApiServer}`);
} catch {
  console.error('API_SERVER_URL must be a valid HTTPS API origin.');
  process.exit(1);
}

const localHosts = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
if (
  apiUrl.protocol !== 'https:'
  || localHosts.has(apiUrl.hostname)
  || apiUrl.hostname.endsWith('.localhost')
  || apiUrl.username
  || apiUrl.password
  || (apiUrl.pathname !== '/' && apiUrl.pathname !== '')
  || apiUrl.search
  || apiUrl.hash
) {
  console.error('API_SERVER_URL must be a public HTTPS origin without a path, query, or fragment.');
  process.exit(1);
}