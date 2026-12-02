import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { cleanPastedHtml, plainText } from '../lib/plain';
import {
  IconAlign,
  IconBold,
  IconHeading,
  IconImage,
  IconItalic,
  IconList,
  IconQuote,
  IconStrike,
  IconType,
  IconUnderline,
} from './Icons';

interface Props {
  value: string;
  onChange: (html: string) => void;
  /** uploads the files and returns the urls to embed */
  onUpload: (files: File[]) => Promise<string[]>;
  placeholder?: string;
  minHeight?: number;
}

const SIZES = [
  { label: 'S', size: '14px' },
  { label: 'M', size: '17px' },
  { label: 'L', size: '22px' },
];

/**
 * A small rich text editor: bold, italic, underline, strike, headings, quotes,
 * lists, alignment, size, typeface, and pictures dropped anywhere in the text.
 */
export function RichEditor({ value, onChange, onUpload, placeholder, minHeight = 220 }: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const dropRange = useRef<Range | null>(null);
  const [focused, setFocused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  /* clear out when the parent resets the draft */
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (value === '' && el.innerHTML !== '') el.innerHTML = '';
  }, [value]);

  const sync = useCallback(() => {
    const el = ref.current;
    if (el) onChange(el.innerHTML);
  }, [onChange]);

  const cmd = (name: string, arg?: string) => {
    ref.current?.focus();
    try {
      document.execCommand('styleWithCSS', false, 'true');
      document.execCommand(name, false, arg);
    } catch {
      /* older browsers */
    }
    sync();
  };

  const insertHtml = (html: string, range?: Range | null) => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    let target = range ?? null;

    if (!target && sel && sel.rangeCount && el.contains(sel.anchorNode)) target = sel.getRangeAt(0);
    if (!target) {
      target = document.createRange();
      target.selectNodeContents(el);
      target.collapse(false);
    }

    target.deleteContents();
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    const frag = tpl.content;
    const last = frag.lastChild;
    target.insertNode(frag);

    if (last) {
      const after = document.createRange();
      after.setStartAfter(last);
      after.collapse(true);
      sel?.removeAllRanges();
      sel?.addRange(after);
    }
    sync();
  };

  const uploadInto = async (files: File[], range?: Range | null) => {
    if (!files.length) return;
    setBusy(true);
    setHint('upload hocche…');
    try {
      const urls = await onUpload(files);
      urls.forEach((url) => insertHtml(`<img src="${url}" alt="">`, range));
      setHint(null);
    } catch {
      setHint('upload holo na');
    } finally {
      setBusy(false);
    }
  };

  const caretFromPoint = (x: number, y: number): Range | null => {
    const doc = document as Document & {
      caretRangeFromPoint?: (x: number, y: number) => Range | null;
      caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    };
    if (doc.caretRangeFromPoint) return doc.caretRangeFromPoint(x, y);
    if (doc.caretPositionFromPoint) {
      const pos = doc.caretPositionFromPoint(x, y);
      if (!pos) return null;
      const r = document.createRange();
      r.setStart(pos.offsetNode, pos.offset);
      r.collapse(true);
      return r;
    }
    return null;
  };

  const B = ({ on, label, children }: { on: () => void; label: string; children: React.ReactNode }) => (
    <button type="button" className="rt-btn" onMouseDown={(e) => e.preventDefault()} onClick={on} title={label} aria-label={label}>
      {children}
    </button>
  );

  return (
    <div className={`rt${focused ? ' is-focus' : ''}`}>
      <motion.div className="rt-bar" layout>
        <B label="Bold" on={() => cmd('bold')}>
          <IconBold />
        </B>
        <B label="Italic" on={() => cmd('italic')}>
          <IconItalic />
        </B>
        <B label="Underline" on={() => cmd('underline')}>
          <IconUnderline />
        </B>
        <B label="Strike" on={() => cmd('strikeThrough')}>
          <IconStrike />
        </B>
        <span className="rt-sep" />
        <B label="Heading" on={() => cmd('formatBlock', 'h2')}>
          <IconHeading />
        </B>
        <B label="Quote" on={() => cmd('formatBlock', 'blockquote')}>
          <IconQuote />
        </B>
        <B label="List" on={() => cmd('insertUnorderedList')}>
          <IconList />
        </B>
        <B label="Centre" on={() => cmd('justifyCenter')}>
          <IconAlign />
        </B>
        <span className="rt-sep" />
        <span className="rt-sizes">
          {SIZES.map((s) => (
            <button
              key={s.label}
              type="button"
              className="rt-size"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                cmd('fontSize', '7');
                // execCommand only offers 1..7, so rewrite to the exact pixel size
                const el = ref.current;
                if (!el) return;
                el.querySelectorAll('span[style*="font-size"]').forEach((node) => {
                  const span = node as HTMLElement;
                  if (span.style.fontSize === 'xxx-large' || span.style.fontSize === '48px') span.style.fontSize = s.size;
                });
                sync();
              }}
              title={`Size ${s.label}`}
            >
              {s.label}
            </button>
          ))}
        </span>
        <span className="rt-sep" />
        <B label="Serif" on={() => cmd('fontName', 'Georgia, serif')}>
          <IconType />
        </B>
        <span className="rt-spacer" />
        <B label="Add a picture" on={() => fileRef.current?.click()}>
          <IconImage />
        </B>
      </motion.div>

      <div
        ref={ref}
        className="rt-area prose"
        contentEditable
        suppressContentEditableWarning
        spellCheck
        role="textbox"
        aria-multiline="true"
        data-placeholder={placeholder ?? 'Likho…'}
        style={{ minHeight }}
        onInput={sync}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          sync();
        }}
        onPaste={(e) => {
          const files = Array.from(e.clipboardData?.files ?? []);
          if (files.length) {
            e.preventDefault();
            void uploadInto(files);
            return;
          }
          const html = e.clipboardData?.getData('text/html') ?? '';
          if (!html) return; /* plain text can come in as it is */
          e.preventDefault();
          const clean = cleanPastedHtml(html);
          if (!clean) return;
          try {
            document.execCommand('insertHTML', false, clean);
          } catch {
            document.execCommand('insertText', false, plainText(clean));
          }
          sync();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          dropRange.current = caretFromPoint(e.clientX, e.clientY);
        }}
        onDrop={(e) => {
          const files = Array.from(e.dataTransfer.files);
          if (!files.length) return;
          e.preventDefault();
          const range = caretFromPoint(e.clientX, e.clientY) ?? dropRange.current;
          void uploadInto(files, range);
        }}
      />

      <div className="rt-foot">
        <span className="rt-hint">
          {hint ?? (busy ? 'ek minit…' : 'chhobi drag kore lekhar majhe rakho')}
        </span>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = '';
          void uploadInto(files);
        }}
      />
    </div>
  );
}
