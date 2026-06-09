/** PWA install tutorial screenshots (served from /public/docs/gitbook/install). */

export const ANDROID_INSTALL_STEPS = [
  'android-01-open',
  'android-02-menu',
  'android-03-confirm',
  'android-04-home',
] as const;

export const IOS_INSTALL_STEPS = [
  'ios-01-open',
  'ios-02-share',
  'ios-03-add-home',
  'ios-04-confirm',
  'ios-05-home',
] as const;

export function installScreenshotUrl(fileBase: string): string {
  return `/docs/gitbook/install/${fileBase}.png`;
}
