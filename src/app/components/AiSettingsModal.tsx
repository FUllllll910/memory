import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { AI_PROVIDERS, getAiRequestConfig, type AiProvider, type AiSettings } from '../lib/aiSettings';
import { testAiConnection } from '../lib/aiOrganizer';

interface Props { settings: AiSettings; onSave: (value: AiSettings) => void; onClose: () => void }

export function AiSettingsModal({ settings, onSave, onClose }: Props) {
  const [draft, setDraft] = useState({ ...settings });
  const [visible, setVisible] = useState(false);
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState('');
  const closeRef = useRef<HTMLButtonElement>(null);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => { controller.current?.abort(); previous?.focus(); };
  }, []);
  const change = (patch: Partial<AiSettings>) => {
    controller.current?.abort();
    setDraft((current) => ({ ...current, ...patch }));
    setStatus('');
    setTesting(false);
  };
  const test = async () => {
    const current = new AbortController();
    controller.current = current;
    setTesting(true);
    setStatus('');
    try {
      getAiRequestConfig(draft);
      await testAiConnection(draft, current.signal);
      if (!current.signal.aborted) setStatus('连接成功，模型已通过测试图的内容识别。');
    } catch (error) {
      if (!current.signal.aborted) setStatus(error instanceof Error ? error.message : '连接失败，请重试。');
    } finally {
      if (!current.signal.aborted) setTesting(false);
    }
  };
  const save = () => {
    if (draft.mode === 'custom' && !draft.model.trim()) {
      setStatus('请填写模型名称。');
      return;
    }
    onSave(draft);
    onClose();
  };
  return (
    <div className="settings-overlay" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="settings-panel" role="dialog" aria-modal="true" aria-labelledby="ai-settings-title"
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose();
          if (event.key !== 'Tab') return;
          const elements = event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input, select');
          const first = elements[0]; const last = elements[elements.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
          if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }}>
        <header className="settings-heading"><div><h2 id="ai-settings-title">AI 整理设置</h2><p>为你的记忆选择整理方式</p></div>
          <button ref={closeRef} className="icon-button" aria-label="关闭设置" onClick={onClose}><X size={20} /></button>
        </header>
        <div className="settings-body">
          <label className="settings-field">使用方式
            <select value={draft.mode} onChange={(event) => change({ mode: event.target.value as AiSettings['mode'] })}>
              <option value="default">网站默认服务</option><option value="custom">使用我的接口密钥</option><option value="off">关闭 AI</option>
            </select>
          </label>
          {draft.mode === 'default' && <p className="settings-note">点击「识别并推荐」 时使用网站配置的模型。服务不可用时会显示原因，并提供标注为「本地建议」 的本地规则建议。</p>}
          {draft.mode === 'off' && <p className="settings-note">关闭后，可手动填写标题、标签和回忆。</p>}
          {draft.mode === 'custom' && <>
            <label className="settings-field">服务商与区域
              <select value={draft.provider} onChange={(event) => {
                const provider = event.target.value as AiProvider;
                change({ provider, model: AI_PROVIDERS[provider].models[0], apiKey: '' });
              }}>
                {Object.entries(AI_PROVIDERS).map(([id, provider]) => <option key={id} value={id}>{provider.label}</option>)}
              </select>
            </label>
            <label className="settings-field">视觉模型
              <input list="vision-models" value={draft.model} maxLength={120} placeholder="选择或输入模型名称" onChange={(event) => change({ model: event.target.value })} />
              <datalist id="vision-models">{AI_PROVIDERS[draft.provider].models.map((model) => <option key={model} value={model} />)}</datalist>
            </label>
            <p className="settings-note">模型需要支持图片输入。API Key 的区域与所选服务商区域须一致。</p>
            <label className="settings-field">接口密钥（API Key）
              <div className="key-input"><input type={visible ? 'text' : 'password'} value={draft.apiKey} autoComplete="off" spellCheck={false} maxLength={1024}
                placeholder="仅本次会话使用" onChange={(event) => change({ apiKey: event.target.value })} />
                <button type="button" className="icon-button" aria-label={visible ? '隐藏密钥' : '显示密钥'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
              </div>
            </label>
            <button className="text-button" onClick={() => { change({ apiKey: '' }); onSave({ ...draft, apiKey: '' }); }}>清除已保存的会话密钥</button>
            <p className="settings-note">密钥仅保留在当前页面内存中，刷新即清除。点击「识别并推荐」 时，扫描图和密钥经本站后端发送至所选服务商。测试识别会发送一张生成的测试图，可能产生少量调用费用。</p>
          </>}
          {status && <p className="settings-status" role="status">{status}</p>}
        </div>
        <footer className="settings-actions">
          {draft.mode !== 'off' && <button className="secondary-button" disabled={testing || (draft.mode === 'custom' && !draft.apiKey.trim())} onClick={test}>{testing ? '正在验证…' : '测试图片识别'}</button>}
          <button className="primary-button" onClick={save}>保存设置</button>
        </footer>
      </section>
    </div>
  );
}
