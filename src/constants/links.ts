/**
 * Public URLs used by the app. The API base can be overridden for local testing with
 * EXPO_PUBLIC_API_BASE (e.g. http://localhost:3000 with `node web/dev-server.mjs`).
 * TODO before release: move to the final domain, publish /terms, and set a real support address
 * (hello@example.com is the web site's placeholder too).
 */
export const SITE_URL = 'https://licenseready.ncloudlab.com';
export const API_BASE = process.env.EXPO_PUBLIC_API_BASE ?? SITE_URL;
export const PRIVACY_URL = `${SITE_URL}/privacy`;
export const TERMS_URL = `${SITE_URL}/terms`;
export const SUPPORT_EMAIL = 'hello@example.com';
