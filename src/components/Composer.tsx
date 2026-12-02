import { useEffect, useRef, useState } from 'react';
import { PEOPLE, type Member } from '../../shared/types';
import { Avatar } from './Avatar';
import { IconClose, IconMic, IconPhoto, IconSend, IconStop, IconVideo } from './Icons';
import { startRecording, type Recorder } from '../lib/mic';
import { useAutoGrow } from '../lib/hooks';
import { bytes } from '../lib/format';

interface Props {
  member: Member;
  onSubmit: (text: string, files: File[]) => Promise<void>;
  onToast: (msg: string) => void;
}

export function Composer({ member, onSubmit, onToast }: Props) {
  const [text, setText] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const photoRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<Recorder | null>(null);
  const textRef = useAutoGrow(text);
  const person = PEOPLE[member];

  useEffect(() => {
    if (!recording) return;
    setElapsed(0);
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  const add = (list: FileList | File[] | null) => {
    if (!list) return;
    const incoming = Array.from(list).filter(
      (f) => f.type.startsWith('image/') || f.type.startsWith('video/') || f.type.startsWith('audio/'),
    );
    if (!incoming.length) return;
    setFiles((prev) => [...prev, ...incoming].slice(0, 6));
  };

  const toggleRecord = async () => {
    if (recording) {
      const rec = recorderRef.current;
      recorderRef.current = null;
      setRecording(false);
      const file = rec ? await rec.stop() : null;
      if (file && file.size > 0) {
        add([file]);
        onToast('voice note ready');
      }
      return;
    }
    try {
      recorderRef.current = await startRecording();
      setRecording(true);
    } catch {
      onToast('mic bondho ache, permission dao');
    }
  };

  const cancelRecord = () => {
    recorderRef.current?.cancel();
    recorderRef.current = null;
    setRecording(false);
  };

  const submit = async () => {
    const body = text.trim();
    if ((!body && !files.length) || busy) return;
    setBusy(true);
    try {
      await onSubmit(body, files);
      setText('');
      setFiles([]);
    } finally {
      setBusy(false);
    }
  };

  const ready = Boolean(text.trim() || files.length);

  return (
    <section
      className={`glass composer${dragging ? ' is-drop' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        add(e.dataTransfer.files);
      }}
    >
      <div className="composer-top">
        <Avatar member={member} size="lg" ring />
        <textarea
          ref={textRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              void submit();
            }
          }}
          placeholder={`Ki likhcho, ${person.name}? ekta chhobi, ekta kotha, ekta din…`}
          rows={1}
          aria-label="Write a post"
        />
      </div>

      {files.length > 0 && (
        <div className="attachments">
          {files.map((f, i) => (
            <div className="thumb" key={`${f.name}-${i}`}>
              {f.type.startsWith('image/') ? (
                <img src={URL.createObjectURL(f)} alt={f.name} />
              ) : f.type.startsWith('video/') ? (
                <video src={URL.createObjectURL(f)} muted playsInline />
              ) : (
                <span className="thumb-label">voice</span>
              )}
              <button
                className="thumb-x"
                onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                aria-label={`Remove ${f.name}`}
              >
                <IconClose />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="chips">
        <button className="chip" onClick={() => photoRef.current?.click()}>
          <IconPhoto /> photo
        </button>
        <button className="chip" onClick={() => videoRef.current?.click()}>
          <IconVideo /> video
        </button>
        <button className={`chip${recording ? ' is-rec' : ''}`} onClick={() => void toggleRecord()}>
          {recording ? <IconStop /> : <IconMic />}
          {recording ? `shunchi… ${elapsed}s` : 'voice'}
        </button>
        {recording && (
          <button className="chip" onClick={cancelRecord}>
            <IconClose width={13} height={13} /> cancel
          </button>
        )}
      </div>

      <div className="composer-foot">
        <span className="composer-hint">
          {files.length ? `${files.length} file${files.length > 1 ? 's' : ''} · ${bytes(files.reduce((n, f) => n + f.size, 0))}` : '⌘ + enter diye post'}
        </span>
        <button className="btn-primary" onClick={() => void submit()} disabled={!ready || busy}>
          <IconSend width={14} height={14} />
          {busy ? 'pathacchi…' : 'Post koro'}
        </button>
      </div>

      <input
        ref={photoRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          add(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={videoRef}
        type="file"
        accept="video/*"
        multiple
        hidden
        onChange={(e) => {
          add(e.target.files);
          e.target.value = '';
        }}
      />
    </section>
  );
}
