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
