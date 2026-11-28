/**
 * Firebase App Check initialization for MediGuide.
 *
 * App Check is REQUIRED by Firebase AI Logic.
 * This module initialises App Check using a debug provider in development
 * and a reCAPTCHA v3 provider in production.
 *
 * IMPORTANT: Never hardcode a debug token. Never commit a reCAPTCHA site key
 * directly in source; read it from the environment variable VITE_RECAPTCHA_SITE_KEY.
 *
 * To activate App Check for Firebase AI Logic:
 *  1. Enable App Check in the Firebase Console → App Check.
 *  2. Register a reCAPTCHA v3 site key (console.cloud.google.com/security/recaptcha).
 *  3. Set VITE_RECAPTCHA_SITE_KEY in your .env file.
 *  4. For local development: run the app, copy the debug token printed to the
 *     browser console, and add it to Firebase Console → App Check → Debug tokens.
 */
import { initializeAppCheck, ReCaptchaV3Provider, type AppCheck } from 'firebase/app-check';
import { app } from '@/lib/firebase';

let _appCheck: AppCheck | null = null;
let _initAttempted = false;

/**
 * Initialise Firebase App Check.
 * Safe to call multiple times — subsequent calls return the existing instance.
 */
export function initAppCheck(): AppCheck | null {
  if (_initAttempted) return _appCheck;
  _initAttempted = true;

  const reCaptchaKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY as string | undefined;

  try {
    if (import.meta.env.DEV) {
      // In development, the Firebase SDK will auto-generate a debug token and
      // print it to the console. Register that token in Firebase Console →
      // App Check → Debug tokens for your app.
      // We set the flag BEFORE calling initializeAppCheck.
      ((self as unknown) as Record<string, unknown>)['FIREBASE_APPCHECK_DEBUG_TOKEN'] = true;

      // In dev mode, initialize with the provided key or debug provider fallback
      _appCheck = initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(
          reCaptchaKey && reCaptchaKey.trim() !== '' && !reCaptchaKey.startsWith('your_')
            ? reCaptchaKey.trim()
            : 'debug-recaptcha-site-key-placeholder'
        ),
        isTokenAutoRefreshEnabled: true,
      });
      console.info(
        '[AppCheck] Development mode active. Register the debug token shown in console in Firebase Console → App Check.'
      );
    } else {
      // Production mode: only initialize if a genuine reCAPTCHA site key is configured
      if (reCaptchaKey && reCaptchaKey.trim() !== '' && !reCaptchaKey.startsWith('your_')) {
        _appCheck = initializeAppCheck(app, {
          provider: new ReCaptchaV3Provider(reCaptchaKey.trim()),
          isTokenAutoRefreshEnabled: true,
        });
        console.info('[AppCheck] Initialised with production reCAPTCHA v3 provider.');
      } else {
        console.warn(
          '[AppCheck] VITE_RECAPTCHA_SITE_KEY not configured. ' +
            'Firebase AI Logic requests will fail App Check enforcement in production. ' +
            'Set VITE_RECAPTCHA_SITE_KEY in your environment.'
        );
        _appCheck = null;
      }
    }
  } catch (err) {
    // App Check may already be initialised (e.g., HMR re-runs)
    console.warn('[AppCheck] Initialisation skipped or already active:', err);
  }

  return _appCheck;
}

export function getAppCheck(): AppCheck | null {
  return _appCheck;
}
