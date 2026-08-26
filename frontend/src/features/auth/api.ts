import { apiRequest } from '../../shared/api';

export interface UserOut {
  id: string;
  email: string;
  full_name: string;
  preferred_language: 'en' | 'ar';
  roles: string[];
  permissions: string[];
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: UserOut;
}

export function login(email: string, password: string): Promise<TokenResponse> {
  return apiRequest<TokenResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function logout(token: string): Promise<void> {
  return apiRequest<void>('/api/auth/logout', { method: 'POST' }, token);
}

export function me(token: string): Promise<UserOut> {
  return apiRequest<UserOut>('/api/auth/me', { method: 'GET' }, token);
}

export function updateLanguage(token: string, preferred_language: 'en' | 'ar'): Promise<UserOut> {
  return apiRequest<UserOut>(
    '/api/auth/me/language',
    { method: 'PATCH', body: JSON.stringify({ preferred_language }) },
    token,
  );
}
