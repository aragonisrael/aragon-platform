import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { supabase } from '../supabaseClient';

const FALLBACK_VERSION = '1.9.2';
const ANDROID_FALLBACK_STORE =
  'https://play.google.com/store/apps/details?id=co.il.aragon.app';
const IOS_FALLBACK_STORE = 'https://apps.apple.com/app/id6777690386';

export function parseVersionParts(version) {
  if (!version || typeof version !== 'string') return [0, 0, 0];
  return version
    .trim()
    .replace(/^v/i, '')
    .split(/[.+-]/)
    .filter(Boolean)
    .slice(0, 3)
    .map((part) => {
      const n = parseInt(part, 10);
      return Number.isFinite(n) ? n : 0;
    })
    .concat([0, 0, 0])
    .slice(0, 3);
}

/** @returns {number} negative if a < b, 0 if equal, positive if a > b */
export function compareVersions(a, b) {
  const left = parseVersionParts(a);
  const right = parseVersionParts(b);
  for (let i = 0; i < 3; i += 1) {
    if (left[i] !== right[i]) return left[i] - right[i];
  }
  return 0;
}

export async function getInstalledAppVersion() {
  try {
    if (Capacitor.isNativePlatform()) {
      const info = await App.getInfo();
      if (info?.version) return info.version;
    }
  } catch (err) {
    console.error('getInstalledAppVersion', err);
  }
  return import.meta.env.VITE_APP_VERSION || FALLBACK_VERSION;
}

export async function fetchAppVersionConfig() {
  const { data, error } = await supabase
    .from('app_version_config')
    .select('latest_version, min_version, ios_store_url, android_store_url, message')
    .eq('id', 1)
    .maybeSingle();

  if (error) {
    console.error('fetchAppVersionConfig', error);
    return null;
  }
  return data;
}

export function resolveStoreUrl(config) {
  const platform = Capacitor.getPlatform();
  if (platform === 'ios') {
    return config?.ios_store_url || IOS_FALLBACK_STORE;
  }
  if (platform === 'android') {
    return config?.android_store_url || ANDROID_FALLBACK_STORE;
  }
  return (
    config?.android_store_url ||
    config?.ios_store_url ||
    ANDROID_FALLBACK_STORE
  );
}

export function openStoreUrl(url) {
  if (!url) return;
  if (Capacitor.isNativePlatform()) {
    window.open(url, '_system');
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

/**
 * @returns {'force' | 'soft' | null}
 */
export function decideUpdateMode(installed, config) {
  if (!config?.latest_version) return null;
  const min = config.min_version || '0.0.0';
  const latest = config.latest_version;

  if (compareVersions(installed, min) < 0) return 'force';
  if (compareVersions(installed, latest) < 0) return 'soft';
  return null;
}
