// Only these destinations can receive user-supplied credentials.
export const AI_PROVIDERS = {
  dashscope: {
    label: '阿里云百炼 · 中国内地',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    models: ['qwen-vl-plus', 'qwen-vl-max'],
  },
  'dashscope-intl': {
    label: '阿里云百炼 · 国际',
    baseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
    models: ['qwen-vl-plus', 'qwen-vl-max'],
  },
  openai: {
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    models: ['gpt-4o-mini', 'gpt-4o'],
  },
};
