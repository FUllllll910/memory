# Vision model integrations

Reviewed 2026-12-06. All providers use a server-side allowlist of OpenAI-compatible chat completion endpoints. User input cannot override the endpoint, headers, or compatibility parameters. API keys stay in page memory; switching providers clears the draft key. Existing saved provider/model preferences remain readable, including IDs outside the preset list.

| Provider | Presets | Official reference |
|---|---|---|
| Alibaba Cloud, China / Singapore | qwen3-vl-flash, qwen3-vl-plus, qwen-vl-plus, qwen-vl-max | https://help.aliyun.com/en/model-studio/qwen-vl-compatible-with-openai |
| OpenAI | gpt-5.2; existing gpt-4o-mini and gpt-4o retained | https://developers.openai.com/api/docs/models/gpt-5.2 |
| Google Gemini | gemini-3.5-flash-lite, gemini-3.8-flash, gemini-4-hydrogen | https://ai.google.dev/gemini-api/docs/models |
| Zhipu AI | glm-4.6v-flash, glm-4.6v-flashx, glm-4.6v | https://docs.bigmodel.cn/cn/guide/models/vlm/glm-4.6v |
| SiliconFlow China | Qwen/Qwen3-VL-8B-Instruct, Qwen/Qwen3-VL-30B-A3B-Instruct | https://cloud.siliconflow.cn/open/models?types=chat |

## Compatibility

- OpenAI uses `max_completion_tokens`; the GPT-5.2 preset disables reasoning for this short metadata task. https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create
- Gemini uses its official OpenAI-compatible endpoint and low reasoning for Gemini 3/4 models. https://ai.google.dev/gemini-api/docs/openai
- GLM-4.6V presets disable thinking; other custom GLM IDs keep their defaults. https://docs.bigmodel.cn/cn/guide/capabilities/thinking-mode
- SiliconFlow accepts the same image content format. https://docs.siliconflow.cn/docs/userguide/capabilities/multimodal-vision
- The request token budget is 4096 for OpenAI, Gemini and GLM, and 1024 for the remaining routes. Truncated output produces a controlled error rather than misleading suggestions.
- Alibaba's existing shared China / Singapore domains remain supported by its documentation. No workspace-specific URL is accepted from the client.

## Validation and limits

Automated tests mock provider responses and verify endpoint routing, credentials, image forwarding, model IDs, compatibility options, image-test verification and error handling. They do not assert real provider availability or account entitlement. No live paid call was made. Users can verify their own key/model with **Test image recognition**. Availability, quotas and billing remain provider/account dependent. The generic custom model field accepts other image-capable IDs from the selected provider, including models absent from these presets.

The retrieved catalogs marked some earlier Gemini models and SiliconFlow's Qwen3-VL-235B variants deprecated; these were not added as new presets. Existing user configuration is never migrated silently.
