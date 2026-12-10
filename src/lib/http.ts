import axios from 'axios';

/** Cliente preparado para integrações REST da instituição (SUAP, portal etc.). */
export const institutionApi = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL || undefined,
  timeout: 12000,
  headers: { Accept: 'application/json' },
});

export function hasInstitutionApi(): boolean {
  return Boolean(process.env.EXPO_PUBLIC_API_URL);
}
