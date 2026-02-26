export type ProviderInfo = {
  registrationId: string;
  displayName: string;
  authorizationUri: string;
  userInfoUri: string | null;
  supportsUserInfo: boolean;
  supportsTestCall: boolean;
  capabilities: Record<string, boolean>;
};

export type WhoAmI = {
  provider: string;
  subject: string;
  email: string | null;
  name: string | null;
  scopes: string[];
  expiresAt: string | null;
  claims?: Record<string, unknown>;
};
