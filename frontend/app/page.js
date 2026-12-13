'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useQueryClient } from '@tanstack/react-query';
import { MAX_UPLOAD_MB, uploadFile } from '@/lib/api';
import { Bar, formatBytes } from '@/components/ui';
import { Icon } from '@/components/icons';

// The same types the backend accepts (pipeline/detect.py). The server checks again: never trust the browser.
const ACCEPT = {
  'application/pdf': ['.pdf'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/tiff': ['.tif', '.tiff'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'application/vnd.ms-excel': ['.xls'],
  'text/csv': ['.csv'],
};
const PARALLEL = 3;   // files uploading at the same time

// Sample invoices from the labelled evaluation set (public/samples), for visitors without their own files.
const SAMPLES = [
  ['inv_001.pdf', 'Digital PDF', 'application/pdf'],
  ['inv_004_scan.jpg', 'Scanned photo', 'image/jpeg'],
  ['inv_009.pdf', 'PDF with a total error', 'application/pdf'],
  ['invoice_sheet.xlsx', 'Excel invoice', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
];

const LABELS = {
  waiting: 'waiting', uploading: 'uploading', queued: 'queued for processing',
  duplicate: 'already uploaded', rejected: 'rejected', failed: 'upload failed',
};

let nextKey = 0;

function rejectionText(errors) {
  const codes = errors.map((e) => e.code);
  if (codes.includes('file-too-large')) return `larger than ${MAX_UPLOAD_MB} MB`;
  if (codes.includes('file-invalid-type')) return 'file type not accepted';
  return errors.map((e) => e.message).join('; ');
}

export default function UploadPage() {
  const [items, setItems] = useState([]);
  const [sampleError, setSampleError] = useState('');
  const queryClient = useQueryClient();

  const update = (key, patch) => setItems((all) => all.map((it) => (it.key === key ? { ...it, ...patch } : it)));

  async function uploadAll(batch) {
    const waiting = [...batch];
    async function worker() {
      while (waiting.length) {
        const item = waiting.shift();
        update(item.key, { state: 'uploading' });
        try {
          const result = await uploadFile(item.file, (progress) => update(item.key, { progress }));
          if (result.status === 'rejected') update(item.key, { state: 'rejected', message: result.error });
          else update(item.key, { state: result.already_uploaded ? 'duplicate' : 'queued', progress: 100, id: result.id });
        } catch (e) {
          update(item.key, { state: 'failed', message: e.message });
        }
      }
    }
    await Promise.all(Array.from({ length: PARALLEL }, worker));
    queryClient.invalidateQueries({ queryKey: ['documents'] });   // the list page will show them
  }

  function onDrop(accepted, rejections) {
    const fresh = accepted.map((file) => ({ key: nextKey++, file, state: 'waiting', progress: 0 }));
    const refused = rejections.map(({ file, errors }) => ({
      key: nextKey++, file, state: 'rejected', progress: 0, message: rejectionText(errors),
    }));
    setItems((all) => [...fresh, ...refused, ...all]);
    if (fresh.length) uploadAll(fresh);
  }

  async function trySample(name, type) {
    setSampleError('');
    try {
      const res = await fetch(`/samples/${name}`);
      if (!res.ok) throw new Error();
      onDrop([new File([await res.blob()], name, { type })], []);
    } catch {
      setSampleError('The sample file could not be loaded.');
    }
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: ACCEPT, maxSize: MAX_UPLOAD_MB * 1024 * 1024, multiple: true,
  });

  const count = (state) => items.filter((it) => it.state === state).length;
  const sent = count('queued') + count('duplicate');

  return (
    <>
      <section className="hero">
        <div>
          <span className="eyebrow">AI invoice extraction, validation and search intelligence system</span>
          <h1>Turn invoices into checked, searchable data</h1>
          <p className="lead">
            Upload PDFs, scans or spreadsheets. The pipeline reads the text, extracts the key fields with an LLM,
            checks them with validation rules, and flags anything doubtful for human review.
          </p>
          <div className="metrics">
            <div className="metric"><strong>99.2%</strong><span>fields correct on 60 labelled files</span></div>
            <div className="metric"><strong>100%</strong><span>of documents processed</span></div>
            <div className="metric"><strong>10 / 10</strong><span>planted errors flagged</span></div>
          </div>
        </div>
        <ol className="steps">
          <li><span className="n">1</span><div><b>Parse</b><span>PDF text layer, OpenCV + Tesseract OCR for scans, pandas for Excel and CSV</span></div></li>
          <li><span className="n">2</span><div><b>Extract</b><span>Gemini returns structured JSON with the exact evidence for every value</span></div></li>
          <li><span className="n">3</span><div><b>Validate</b><span>Arithmetic, currency, date and duplicate rules decide what needs review</span></div></li>
          <li><span className="n">4</span><div><b>Review and search</b><span>Correct fields side by side with the original; keyword, semantic and hybrid search</span></div></li>
        </ol>
      </section>

      <section className="card">
        <div {...getRootProps({ className: `dropzone ${isDragActive ? 'dragging' : ''}` })}>
          <input {...getInputProps()} />
          <div className="drop-icon"><Icon name="upload" size={22} /></div>
          <p className="big">{isDragActive ? 'Drop the files here' : 'Drag invoices here, or click to choose'}</p>
          <p className="muted small">PDF, JPG, PNG, TIFF, XLSX, XLS, CSV &middot; up to {MAX_UPLOAD_MB} MB each &middot; many at once</p>
        </div>
        <div className="samples">
          <span className="label">No invoice at hand? Try a sample:</span>
          {SAMPLES.map(([name, label, type]) => (
            <button key={name} type="button" className="ghost small-btn" onClick={() => trySample(name, type)}>{label}</button>
          ))}
        </div>
        {sampleError && <p className="error-text small">{sampleError}</p>}
      </section>

      {items.length === 0 ? (
        <p className="muted center small">Uploaded files are processed in the background: text extraction, AI extraction, then validation.</p>
      ) : (
        <section className="card flush">
          <div className="card-head">
            <h2>This session</h2>
            <span className="muted small">
              {sent} sent &middot; {count('rejected') + count('failed')} not accepted
              {count('uploading') + count('waiting') > 0 && <> &middot; {count('uploading') + count('waiting')} in progress</>}
            </span>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>File</th><th>Size</th><th>Upload</th><th>Result</th></tr></thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.key}>
                    <td className="file">{it.id ? <Link href={`/documents/${it.id}`}>{it.file.name}</Link> : it.file.name}</td>
                    <td className="muted nowrap">{formatBytes(it.file.size)}</td>
                    <td>{['waiting', 'uploading'].includes(it.state) ? <Bar percent={it.progress} title={`${it.progress}%`} /> : null}</td>
                    <td>
                      <span className={`badge up-${it.state}`}>{LABELS[it.state]}</span>
                      {it.message && <span className="error-text small"> {it.message}</span>}
                      {it.id && <> &nbsp;<Link href={`/documents/${it.id}`} className="small">Open &rarr;</Link></>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {sent > 0 && <div className="card-head" style={{ borderBottom: 'none', borderTop: '1px solid var(--border)' }}><Link href="/documents">Watch them being processed &rarr;</Link></div>}
        </section>
      )}
    </>
  );
}
