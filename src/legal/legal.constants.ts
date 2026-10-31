export const LEGAL_CURRENT_VERSIONS = {
  terms: '2026-10-31',
  privacy: '2026-10-31',
} as const;

export const LEGAL_PUBLIC_PATHS = {
  terms: '/legal/terms',
  privacy: '/legal/privacy',
  health: '/legal/health',
  deletion: '/legal/deletion',
  subprocessors: '/legal/subprocessors',
} as const;

export const LEGAL_REQUIRED_ACTIONS = [
  'age_confirmation',
  'terms_acceptance',
  'privacy_acknowledgement',
] as const;

export type LegalActionKey = (typeof LEGAL_REQUIRED_ACTIONS)[number];

export const LEGAL_ACCEPTANCE_BYPASS = 'legalAcceptanceBypass';

export function currentVersionForLegalAction(action: LegalActionKey): string {
  return action === 'privacy_acknowledgement'
    ? LEGAL_CURRENT_VERSIONS.privacy
    : LEGAL_CURRENT_VERSIONS.terms;
}
