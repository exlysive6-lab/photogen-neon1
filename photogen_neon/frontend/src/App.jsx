import React, { useState } from 'react';
import axios from 'axios';

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [apiUrl, setApiUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [inputFile, setInputFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  function onFile(e) {
    const f = e.target.files[0];
    if (!f) return;
    setInputFile(f);
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result);
    reader.readAsDataURL(f);
  }

  async function generate() {
    if (!apiUrl || !apiKey) { alert('Введите API URL и API Key'); return; }
    if (!inputFile) { alert('Загрузите исходное фото'); return; }
    setLoading(true);
    setProgress(10);
    try {
      const base64 = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result.split(',')[1]);
        r.onerror = rej;
        r.readAsDataURL(inputFile);
      });
      setProgress(30);

      const body = {
        prompt: prompt || 'Photorealistic edit based on input image',
        image: base64,
        model: 'flux-1.1',
        options: { guidance: 7.5 }
      };

      setProgress(50);

      const resp = await axios.post(apiUrl, body, {
        headers: {
          Authorization: 'Bearer ' + apiKey,
          'Content-Type': 'application/json'
        },
        timeout: 120000
      });
      setProgress(85);

      const data = resp.data || {};
      let images = [];
      if (Array.isArray(data.images) && data.images.length) images = data.images;
      else if (data.output && Array.isArray(data.output) && data.output.length)
        images = data.output.map(o => o.image || o.url).filter(Boolean);
      else if (data.image) images = [data.image];
      else if (data.result) images = data.result.images || data.result.urls || [];

      images = images.map(u => {
        if (typeof u === 'string' && u.startsWith('http')) return u;
        if (typeof u === 'string') {
          if (u.startsWith('data:')) return u;
          return 'data:image/png;base64,' + u;
        }
        return null;
      }).filter(Boolean);

      setResults(images);
      setProgress(100);
      setTimeout(()=>setProgress(0), 800);
    } catch (err) {
      console.error(err);
      alert('Ошибка генерации: ' + (err.message || JSON.stringify(err)));
      setProgress(0);
    } finally {
      setLoading(false);
    }
  }

  function downloadAll() {
    results.forEach((src, i) => {
      const a = document.createElement('a');
      a.href = src;
      a.download = `photo_${i+1}.png`;
      a.click();
    });
  }

  return (
    <div className="app">
      <h1 className="neon-logo">Ryslan_AI</h1>

      <div className="panel neon">
        <div className="row">
          <label>API URL</label>
          <input value={apiUrl} onChange={e=>setApiUrl(e.target.value)} placeholder="https://api.your-ai.example/generate" />
        </div>
        <div className="row">
          <label>API Key</label>
          <input value={apiKey} onChange={e=>setApiKey(e.target.value)} placeholder="Bearer token" />
        </div>
        <div className="row">
          <label>Prompt (что модифицировать)</label>
          <textarea value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Make background soft, add warm lighting..." />
        </div>
        <div className="row">
          <label>Upload source photo</label>
          <input type="file" accept="image/*" onChange={onFile} />
        </div>
        {preview && <div className="preview"><img src={preview} alt="preview" /></div>}
        <div className="controls">
          <button onClick={generate} disabled={loading}>{loading ? 'Generating...' : 'Generate'}</button>
          <button onClick={downloadAll} disabled={!results.length}>Download All</button>
        </div>

        <div className="progress"><div className="bar" style={{width: progress+'%'}}></div></div>

        <div className="results">
          {results.map((src,i)=>(
            <div key={i} className="card">
              <img src={src} alt={'res'+i} />
              <a className="dl" href={src} download={`photo_${i+1}.png`}>Download</a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
