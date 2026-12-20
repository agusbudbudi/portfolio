import { useAdminAuthStore } from '../../store/useAdminAuthStore';
import { readParkedClaim } from '../onboarding/claimStore';

/**
 * Whether the onboarding invite (RevampPersonalizeCard) applies to this visitor.
 * Hidden once the visitor has their program: a signed-in user who completed
 * onboarding, or a guest whose answers are parked waiting to be claimed.
 */
export function usePersonalizeInvite(): boolean {
  const signedIn = useAdminAuthStore((s) => !!s.token);
  const status = useAdminAuthStore((s) => s.user?.onboardingStatus);
  // signed in but profile not restored yet: stay hidden rather than flash
  return signedIn ? !!status && status !== 'completed' : readParkedClaim() === null;
}
