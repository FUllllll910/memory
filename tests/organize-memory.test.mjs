import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/organize-memory.js';

const originalFetch = globalThis.fetch;
const originalEnv = Object.fromEntries(['AI_API_KEY', 'AI_BASE_URL', 'AI_MODEL', 'AI_INPUT_MODE'].map((key) => [key, process.env[key]]));
afterEach(() => {
  globalThis.fetch = originalFetch;
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
});
const imageDataUrl = 'data:image/png;base64,aGVsbG8=';
const custom = { provider: 'dashscope', model: 'qwen-vl-plus', apiKey: 'test-key' };
async function call(body, method = 'POST') {
  const response = { statusCode: 200, headers: {}, setHeader(key, value) { this.headers[key] = value; }, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; } };
  await handler({ method, body }, response);
  return response;
}
function mockContent(content) {
  globalThis.fetch = async () => new Response(JSON.stringify({ choices: [{ message: { content } }] }));
}
test('custom model uses the selected endpoint and key even without a site key', async () => {
  delete process.env.AI_API_KEY;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions');
    assert.equal(options.headers.Authorization, 'Bearer test-key');
    assert.equal(options.redirect, 'error');
    const request = JSON.parse(options.body);
    assert.equal(request.model, custom.model);
    assert.match(JSON.stringify(request.messages), /in English/);
    assert.equal(request.messages[1].content[1].image_url.url, imageDataUrl);
    return new Response(JSON.stringify({ choices: [{ message: { content: '```json\n{"title":"A concert","tags":["music"],"confidence":0.8}\n```' } }] }));
  };
  const response = await call({ ai: custom, imageDataUrl });
  assert.equal(response.statusCode, 200);
  assert.equal(response.body.suggestion.source, 'cloud-ai');
  assert.equal(response.headers['Cache-Control'], 'no-store');
});
test('unknown or inherited providers are rejected without a network call', async () => {
  globalThis.fetch = () => { throw Error('Unexpected network call'); };
  for (const provider of ['https://example.com', '__proto__', 'toString']) {
    assert.equal((await call({ ai: { ...custom, provider }, imageDataUrl })).statusCode, 400);
  }
});
test('provider errors never expose keys or upstream response bodies', async () => {
  globalThis.fetch = async () => new Response('secret=test-key', { status: 401 });
  const response = await call({ ai: custom, imageDataUrl });
  assert.equal(response.statusCode, 401);
  assert.ok(!JSON.stringify(response.body).includes('test-key'));
});
test('site settings remain available to existing callers', async () => {
  process.env.AI_API_KEY = 'site-key';
  process.env.AI_BASE_URL = 'https://api.deepseek.com';
  process.env.AI_INPUT_MODE = 'text';
  globalThis.fetch = async (_url, options) => {
    assert.equal(options.headers.Authorization, 'Bearer site-key');
    assert.equal(typeof JSON.parse(options.body).messages[1].content, 'string');
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"title":"Memory"}' } }] }));
  };
  assert.equal((await call({ imageDataUrl })).statusCode, 200);
});
test('vision test verifies image content without giving away the expected answer', async () => {
  globalThis.fetch = async (_url, options) => {
    assert.ok(!JSON.stringify(JSON.parse(options.body).messages).includes('172936'));
    return new Response(JSON.stringify({ choices: [{ message: { content: '172936' } }] }));
  };
  assert.equal((await call({ ai: custom, imageDataUrl, action: 'test', testCode: '172936' })).body.visionVerified, true);
  mockContent('111111');
  assert.equal((await call({ ai: custom, imageDataUrl, action: 'test', testCode: '172936' })).statusCode, 422);
});
test('invalid images, missing keys, large payloads and malformed model responses are handled', async () => {
  delete process.env.AI_API_KEY;
  assert.equal((await call({ imageDataUrl })).statusCode, 503);
  assert.equal((await call({ ai: custom, imageDataUrl: 'https://example.com/pic.png' })).statusCode, 400);
  assert.equal((await call({ ai: custom, imageDataUrl: 'data:image/png;base64,' + 'a'.repeat(3_800_000) })).statusCode, 413);
  mockContent('not JSON');
  assert.equal((await call({ ai: custom, imageDataUrl })).statusCode, 502);
  assert.equal((await call({}, 'GET')).statusCode, 405);
});

test('new providers send the selected model and image only to their fixed endpoint', async () => {
  const cases = [
    ['dashscope-intl', 'qwen3-vl-plus', 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions'],
    ['openai', 'gpt-5.2', 'https://api.openai.com/v1/chat/completions'],
    ['gemini', 'gemini-3.5-flash-lite', 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'],
    ['zhipu', 'glm-4.6v-flash', 'https://open.bigmodel.cn/api/paas/v4/chat/completions'],
    ['siliconflow', 'Qwen/Qwen3-VL-8B-Instruct', 'https://api.siliconflow.cn/v1/chat/completions'],
  ];
  for (const [provider, model, endpoint] of cases) {
    let calls = 0;
    globalThis.fetch = async (url, options) => {
      calls++;
      assert.equal(url, endpoint);
      assert.equal(options.headers.Authorization, 'Bearer test-key');
      assert.equal(options.redirect, 'error');
      const payload = JSON.parse(options.body);
      assert.equal(payload.model, model);
      assert.equal(payload.messages[1].content[1].image_url.url, imageDataUrl);
      assert.equal(payload.apiKey, undefined);
      if (provider === 'openai') {
        assert.equal(payload.max_tokens, undefined);
        assert.equal(payload.max_completion_tokens, 4096);
        assert.equal(payload.reasoning_effort, 'none');
      }
      if (provider === 'gemini') assert.equal(payload.reasoning_effort, 'low');
      if (provider === 'zhipu') assert.deepEqual(payload.thinking, { type: 'disabled' });
      return new Response(JSON.stringify({ choices: [{ message: { content: '{"title":"A garden day","tags":["garden"]}' }, finish_reason: 'stop' }] }));
    };
    const response = await call({ ai: { provider, model, apiKey: 'test-key', baseUrl: 'https://untrusted.example', thinking: { type: 'enabled' } }, imageDataUrl });
    assert.equal(response.statusCode, 200, provider);
    assert.equal(response.body.suggestion.title, 'A garden day');
    assert.equal(calls, 1);
  }
});

test('custom vision model IDs are preserved and the image test uses each provider route', async () => {
  for (const provider of ['gemini', 'zhipu', 'siliconflow']) {
    globalThis.fetch = async (_url, options) => {
      const body = JSON.parse(options.body);
      assert.equal(body.model, 'organization/custom-vision-v2');
      assert.equal(body.messages[0].content[1].image_url.url, imageDataUrl);
      assert.ok(!JSON.stringify(body.messages).includes('284619'));
      return new Response(JSON.stringify({ choices: [{ message: { content: '284619' } }] }));
    };
    const response = await call({ ai: { provider, model: 'organization/custom-vision-v2', apiKey: 'test-key' }, imageDataUrl, action: 'test', testCode: '284619' });
    assert.equal(response.body.visionVerified, true);
  }
});

test('truncated reasoning responses produce a useful controlled error', async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({ choices: [{ message: { content: '' }, finish_reason: 'length' }] }));
  const response = await call({ ai: { ...custom, provider: 'gemini', model: 'gemini-4-hydrogen' }, imageDataUrl });
  assert.equal(response.statusCode, 502);
  assert.match(response.body.error, /response limit/);
});
