import { AI_PROVIDERS } from '../../../shared/aiProviders';
import { platform } from './platform';

export { AI_PROVIDERS };
export type AiProvider = keyof typeof AI_PROVIDERS;
export interface AiSettings {
  mode: 'default' | 'custom' | 'off';
  provider: AiProvider;
  model: string;
  apiKey: string;
}
export const AI_SETTINGS_KEY = 'memorygarden:ai-settings:v1';
export const DEFAULT_AI_SETTINGS: AiSettings = {
  mode: 'default', provider: 'dashscope', model: 'qwen-vl-plus', apiKey: '',
};

export function loadAiSettings(): AiSettings {
  const value = platform.loadJson<Partial<AiSettings> | null>(AI_SETTINGS_KEY, null);
  if (!value || typeof value !== 'object') return { ...DEFAULT_AI_SETTINGS };
  const provider = Object.prototype.hasOwnProperty.call(AI_PROVIDERS, value.provider || '') ? value.provider! : 'dashscope';
  return {
    mode: value.mode === 'custom' || value.mode === 'off' ? value.mode : 'default',
    provider,
    model: typeof value.model === 'string' ? value.model.slice(0, 120) : AI_PROVIDERS[provider].models[0],
    apiKey: '', // Credentials live only in React state and disappear on reload.
  };
}

export function saveAiSettings(settings: AiSettings) {
  return platform.saveJson(AI_SETTINGS_KEY, {
    mode: settings.mode, provider: settings.provider, model: settings.model,
  });
}

export function getAiRequestConfig(settings: AiSettings) {
  if (settings.mode !== 'custom') return undefined;
  if (!settings.apiKey.trim()) throw new Error('请在设置中输入 API Key。本次刷新后需要重新填写。');
  if (!settings.model.trim()) throw new Error('请在设置中填写支持图片输入的模型名称。');
  return { provider: settings.provider, model: settings.model.trim(), apiKey: settings.apiKey.trim() };
}
