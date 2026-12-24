/** Resolves once the launch screen (ad or not) is out of the way, so the radio doesn't start under an ad. */
let finish: () => void = () => {};
export const launchDone = new Promise<void>((resolve) => (finish = resolve));
export const finishLaunch = () => finish();

let claimed = false;
/** True the first time it's asked in this run of the app (a cold start), false after. */
export function firstLaunchThisRun() {
  if (claimed) return false;
  claimed = true;
  return true;
}
