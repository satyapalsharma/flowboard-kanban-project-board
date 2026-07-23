/** Digest email frequency options. */
export type DigestFrequency = "DAILY" | "WEEKLY";

/** The current user's digest email preferences. */
export interface DigestSettings {
  digestFrequency: DigestFrequency;
  digestIncludePRs: boolean;
  digestIncludeCommits: boolean;
}

/** Payload used to update digest email preferences. */
export type DigestSettingsUpdate = Partial<DigestSettings>;

/** Response shape for GET /api/settings. */
export interface DigestSettingsResponse {
  settings: DigestSettings;
}

/** Response shape for PATCH /api/settings. */
export interface DigestSettingsUpdateResponse {
  settings: DigestSettings;
}

/** Error response shape for /api/settings. */
export interface DigestSettingsError {
  error: string;
}
