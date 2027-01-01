// Explicit one-off QA-only build. Never use this file for public guest previews.
declare const CHATLOOP_REVIEW_UID_SHA256: string;
export const features = {
  storage: false,
  google: false,
  github: false,
  appCheck: '',
  vapid: '',
  authenticatedReview: true,
  reviewUidSha256: CHATLOOP_REVIEW_UID_SHA256,
};
