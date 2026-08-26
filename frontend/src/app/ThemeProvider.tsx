import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiRequest } from '../shared/api';

export interface BrandingConfig {
  logo_url: string | null;
  primary_color_hex: string | null;
  updated_at: string;
}

interface ThemeState {
  branding: BrandingConfig | null;
  logoUrl: string | null;
}

const ThemeContext = createContext<ThemeState>({ branding: null, logoUrl: null });

function hexToRgb(hex: string): [number, number, number] | null {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!match) return null;
  return [parseInt(match[1], 16), parseInt(match[2], 16), parseInt(match[3], 16)];
}

function contrastColor(hex: string): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return '#ffffff';
  const [r, g, b] = rgb;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#000000' : '#ffffff';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [branding, setBranding] = useState<BrandingConfig | null>(null);

  useEffect(() => {
    apiRequest<BrandingConfig>('/api/branding', { method: 'GET' })
      .then((config) => {
        setBranding(config);
        if (config.primary_color_hex) {
          document.documentElement.style.setProperty('--brand-primary', config.primary_color_hex);
          document.documentElement.style.setProperty(
            '--brand-primary-contrast',
            contrastColor(config.primary_color_hex),
          );
        }
      })
      .catch(() => undefined);
  }, []);

  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8002';
  const logoUrl = branding?.logo_url ? `${apiBase}${branding.logo_url}` : null;

  return <ThemeContext.Provider value={{ branding, logoUrl }}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeState {
  return useContext(ThemeContext);
}
