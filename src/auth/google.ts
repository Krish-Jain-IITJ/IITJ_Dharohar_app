// Google sign-in needs a development build (it does not run inside Expo Go).
// Until that is set up, this returns null and the login card shows a notice.
// Later: npx expo install @react-native-google-signin/google-signin, then fill this in.
export async function getGoogleIdToken(): Promise<string | null> {
  return null;
}
export const GOOGLE_READY = false;
