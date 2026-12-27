export const DESKTOP_REDIRECT_URI = 'kajate://auth/callback';

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function createPkcePair(): Promise<{
  codeVerifier: string;
  codeChallenge: string;
  state: string;
}> {
  const verifierBytes = new Uint8Array(32);
  crypto.getRandomValues(verifierBytes);
  const codeVerifier = base64UrlEncode(verifierBytes);

  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(codeVerifier)
  );
  const codeChallenge = base64UrlEncode(new Uint8Array(digest));

  const stateBytes = new Uint8Array(16);
  crypto.getRandomValues(stateBytes);
  const state = base64UrlEncode(stateBytes);

  return { codeVerifier, codeChallenge, state };
}

export function buildAuthUrl(
  authBaseUrl: string,
  path: '/auth/login' | '/auth/register',
  pkce: { codeChallenge: string; state: string }
): string {
  const url = new URL(path, authBaseUrl);
  url.searchParams.set('code_challenge', pkce.codeChallenge);
  url.searchParams.set('state', pkce.state);
  url.searchParams.set('redirect_uri', DESKTOP_REDIRECT_URI);
  return url.toString();
}