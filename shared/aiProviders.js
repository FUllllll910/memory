// Only these destinations can receive user-supplied credentials.
// Model IDs and protocol notes: docs/AI-PROVIDERS.md.
export const AI_PROVIDERS = {
  dashscope: {
    label: 'Alibaba Cloud · Mainland China',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    models: ['qwen3-vl-flash', 'qwen3-vl-plus', 'qwen-vl-plus', 'qwen-vl-max'],
    note: 'Use a Mainland China Model Studio key. Availability depends on your region and account.',
    docsUrl: 'https://help.aliyun.com/en/model-studio/qwen-vl-compatible-with-openai',
  },
  'dashscope-intl': {
    label: 'Alibaba Cloud · International',
    baseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
    models: ['qwen3-vl-flash', 'qwen3-vl-plus', 'qwen-vl-plus', 'qwen-vl-max'],
    note: 'Use a Singapore Model Studio key. Mainland China keys are separate.',
    docsUrl: 'https://help.aliyun.com/en/model-studio/qwen-vl-compatible-with-openai',
  },
  openai: {
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    models: ['gpt-5.2', 'gpt-4o-mini', 'gpt-4o'],
    note: 'Use an OpenAI API key with model access. API billing is separate from ChatGPT subscriptions.',
    docsUrl: 'https://developers.openai.com/api/docs/models/gpt-5.2',
  },
  gemini: {
    label: 'Google · Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    models: ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-4-hydrogen'],
    note: 'Use a Gemini API key from Google AI Studio. Model access and quotas depend on your account.',
    docsUrl: 'https://ai.google.dev/gemini-api/docs/models',
  },
  zhipu: {
    label: 'Zhipu AI · GLM',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    models: ['glm-4.6v-flash', 'glm-4.6v-flashx', 'glm-4.6v'],
    note: 'Use a BigModel API key for the China service. Choose a GLM vision model.',
    docsUrl: 'https://docs.bigmodel.cn/cn/guide/models/vlm/glm-4.6v',
  },
  siliconflow: {
    label: 'SiliconFlow · Mainland China',
    baseUrl: 'https://api.siliconflow.cn/v1',
    models: ['Qwen/Qwen3-VL-8B-Instruct', 'Qwen/Qwen3-VL-30B-A3B-Instruct'],
    note: 'Use a key from cloud.siliconflow.cn. Enter the full model ID, including its organization prefix.',
    docsUrl: 'https://docs.siliconflow.cn/docs/userguide/capabilities/multimodal-vision',
  },
};
