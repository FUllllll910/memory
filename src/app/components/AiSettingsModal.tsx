import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, X } from './GardenIcons';
import { AI_PROVIDERS, getAiRequestConfig, type AiProvider, type AiSettings } from '../lib/aiSettings';
import { testAiConnection } from '../lib/aiOrganizer';

interface Props { settings: AiSettings; onSave: (value: AiSettings) => void; onClose: () => void }

export function AiSettingsModal({ settings, onSave, onClose }: Props) {
  const [draft, setDraft] = useState({ ...settings });
  const [customModel, setCustomModel] = useState(() => !AI_PROVIDERS[settings.provider].models.includes(settings.model));
  const provider = AI_PROVIDERS[draft.provider];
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
      if (!current.signal.aborted) setStatus('Connected. The model correctly read the test image.');
    } catch (error) {
      if (!current.signal.aborted) setStatus(error instanceof Error ? error.message : 'Could not connect. Please try again.');
    } finally {
      if (!current.signal.aborted) setTesting(false);
    }
  };
  const save = () => {
    if (draft.mode === 'custom' && !draft.model.trim()) {
      setStatus('Please enter a model name.');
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
          const elements = event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input, select, a[href]');
          const first = elements[0]; const last = elements[elements.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
          if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }}>
        <header className="settings-heading"><div><h2 id="ai-settings-title">AI settings</h2><p>Choose a little help for your memories</p></div>
          <button ref={closeRef} className="icon-button" aria-label="Close settings" onClick={onClose}><X size={20} /></button>
        </header>
        <div className="settings-body">
          <label className="settings-field">How to organize
            <select value={draft.mode} onChange={(event) => change({ mode: event.target.value as AiSettings['mode'] })}>
              <option value="default">Use the website service</option><option value="custom">Use my own API key</option><option value="off">Turn AI off</option>
            </select>
          </label>
          {draft.mode === 'default' && <p className="settings-note">Suggest details uses the website model. If it is unavailable, a reason is shown with clearly labeled local suggestions.</p>}
          {draft.mode === 'off' && <p className="settings-note">With AI off, you can write titles, tags and notes yourself.</p>}
          {draft.mode === 'custom' && <>
            <label className="settings-field">Provider and region
              <select value={draft.provider} onChange={(event) => {
                const provider = event.target.value as AiProvider;
                setCustomModel(false);
                setVisible(false);
                change({ provider, model: AI_PROVIDERS[provider].models[0], apiKey: '' });
              }}>
                {Object.entries(AI_PROVIDERS).map(([id, provider]) => <option key={id} value={id}>{provider.label}</option>)}
              </select>
            </label>
            <label className="settings-field">Vision model
              <select value={customModel ? '__custom__' : draft.model} onChange={(event) => {
                const custom = event.target.value === '__custom__';
                setCustomModel(custom);
                change({ model: custom ? '' : event.target.value });
              }}>
                {provider.models.map(model => <option key={model} value={model}>{model}</option>)}
                <option value="__custom__">Enter a different model…</option>
              </select>
            </label>
            {customModel && <label className="settings-field">Custom vision model ID
              <input value={draft.model} maxLength={120} spellCheck={false} autoComplete="off" placeholder="Full model ID from your provider" onChange={(event) => change({ model: event.target.value })} />
            </label>}
            <p className="settings-note">{provider.note} <a href={provider.docsUrl} target="_blank" rel="noreferrer">Model guide</a></p>
            <p className="settings-note">Choose an image-capable model, then use Test image recognition to check your key and model together.</p>
            <label className="settings-field">API key
              <div className="key-input"><input type={visible ? 'text' : 'password'} value={draft.apiKey} autoComplete="off" spellCheck={false} maxLength={1024}
                placeholder="For this session only" onChange={(event) => change({ apiKey: event.target.value })} />
                <button type="button" className="icon-button" aria-label={visible ? 'Hide key' : 'Show key'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
              </div>
            </label>
            <button className="text-button" onClick={() => { change({ apiKey: '' }); onSave({ ...draft, apiKey: '' }); }}>Clear the session key</button>
            <p className="settings-note">Your key stays in page memory and clears on refresh. Suggest details sends the image and key through our backend to your provider. Testing sends a generated image and may incur a small API charge.</p>
          </>}
          {status && <p className="settings-status" role="status">{status}</p>}
        </div>
        <footer className="settings-actions">
          {draft.mode !== 'off' && <button className="secondary-button" disabled={testing || (draft.mode === 'custom' && !draft.apiKey.trim())} onClick={test}>{testing ? 'Testing…' : 'Test image recognition'}</button>}
          <button className="primary-button" onClick={save}>Save settings</button>
        </footer>
      </section>
    </div>
  );
}
