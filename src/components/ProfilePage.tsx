import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PEOPLE, type Member, type Profile, type ProfileField, type ProfileSection } from '../../shared/types';
import {
  IconArrowLeft,
  IconBook,
  IconCalendar,
  IconCheck,
  IconClose,
  IconHeart,
  IconLock,
  IconPencil,
  IconPhone,
  IconPlus,
  IconSpark,
  IconTrash,
  IconUpload,
  IconWave,
} from './Icons';

const SECTION_ICONS = {
  spark: IconSpark,
  wave: IconWave,
  book: IconBook,
  calendar: IconCalendar,
  heart: IconHeart,
  phone: IconPhone,
} as const;

interface Props {
  profile: Profile;
  viewer: Member;
  onBack: () => void;
  onSave: (next: Profile) => Promise<void>;
  onUpload: (files: File[]) => Promise<string>;
  onOpenPhoto: (url: string) => void;
}

export function ProfilePage({ profile, viewer, onBack, onSave, onUpload, onOpenPhoto }: Props) {
  const [editing, setEditing] = useState(false);
  const isMe = profile.member === viewer;
  const person = PEOPLE[profile.member];

  return (
    <motion.div
      className="profile"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="profile-top">
        <button className="icon-btn" onClick={onBack} aria-label="Back">
          <IconArrowLeft />
        </button>
        <span className="profile-top-label">{isMe ? 'ei tomar porichoy' : `${person.name} er porichoy`}</span>
        {isMe ? (
          <button className="btn-ghost" onClick={() => setEditing((v) => !v)}>
            {editing ? <IconClose width={13} height={13} /> : <IconPencil width={13} height={13} />}
            {editing ? 'bondho' : 'edit'}
          </button>
        ) : (
          <span className="profile-lock">
            <IconLock width={12} height={12} />
            {person.name} nijei edit korte parbe
          </span>
        )}
      </div>

      <div className="profile-hero glass">
        <button className="profile-photo" onClick={() => profile.photo && onOpenPhoto(profile.photo)} aria-label="Open photo">
          {profile.photo ? (
            <img src={profile.photo} alt={profile.displayName} />
          ) : (
            <span className="profile-initial">{person.initial}</span>
          )}
          <span className="profile-ring" aria-hidden="true" />
        </button>
        <div className="profile-id">
          <p className="profile-kicker">{profile.member === 'mimi' ? 'she' : 'he'} · {person.name}</p>
          <h1 className="profile-name">{profile.displayName}</h1>
          {profile.tagline && <p className="profile-tagline">{profile.tagline}</p>}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {editing && isMe ? (
          <ProfileEditor
            key="editor"
            profile={profile}
            onCancel={() => setEditing(false)}
            onUpload={onUpload}
            onSave={async (next) => {
              await onSave(next);
              setEditing(false);
            }}
          />
        ) : (
          <motion.div key="view" className="profile-sections" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {profile.sections.map((section, i) => (
              <Section key={section.id} section={section} index={i} />
            ))}
            {profile.sections.length === 0 && (
              <p className="empty">
                <b>ekhono kichu nei</b>
                {isMe ? 'edit kore tomar kotha lekho' : 'ei porichoy ekhono lekha hoy ni'}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function Section({ section, index }: { section: ProfileSection; index: number }) {
  const Icon = SECTION_ICONS[section.icon] ?? IconSpark;
  return (
    <motion.section
      className="p-section glass"
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.55, delay: Math.min(index, 5) * 0.05, ease: [0.16, 1, 0.3, 1] }}
    >
      <header className="p-section-head">
        <span className="p-section-icon">
          <Icon width={15} height={15} />
        </span>
        <div>
          <p className="p-section-kicker">{section.kicker}</p>
          <h2 className="p-section-title">{section.title}</h2>
        </div>
      </header>

      <div className="p-fields">
        {section.fields.map((field) => (
          <Field key={field.id} field={field} />
        ))}
      </div>
    </motion.section>
  );
}

function Field({ field }: { field: ProfileField }) {
  if (field.kind === 'list') {
    const items = field.value.split('\n').filter((x) => x.trim());
    return (
      <div className="p-field p-field-list">
        <span className="p-label">{field.label}</span>
        <ul className="p-books">
          {items.map((item) => (
            <li key={item}>
              <IconBook width={13} height={13} />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div className={`p-field${field.kind === 'long' ? ' is-long' : ''}`}>
      <span className="p-label">{field.label}</span>
      <span className="p-value">{field.value}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ editor */

interface EditorProps {
  profile: Profile;
  onCancel: () => void;
  onSave: (next: Profile) => Promise<void>;
  onUpload: (files: File[]) => Promise<string>;
}

function ProfileEditor({ profile, onCancel, onSave, onUpload }: EditorProps) {
  const [draft, setDraft] = useState<Profile>(() => JSON.parse(JSON.stringify(profile)) as Profile);
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);

  const patchField = (sectionId: string, fieldId: string, value: string) => {
    setDraft((d) => ({
      ...d,
      sections: d.sections.map((s) =>
        s.id === sectionId ? { ...s, fields: s.fields.map((f) => (f.id === fieldId ? { ...f, value } : f)) } : s,
      ),
    }));
  };

  const addField = (sectionId: string) => {
    setDraft((d) => ({
      ...d,
      sections: d.sections.map((s) =>
        s.id === sectionId
          ? { ...s, fields: [...s.fields, { id: `f${Date.now()}`, label: 'Notun', value: '', kind: 'text' }] }
          : s,
      ),
    }));
  };

  const removeField = (sectionId: string, fieldId: string) => {
    setDraft((d) => ({
      ...d,
      sections: d.sections.map((s) =>
        s.id === sectionId ? { ...s, fields: s.fields.filter((f) => f.id !== fieldId) } : s,
      ),
    }));
  };

  return (
    <motion.div className="profile-editor" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      <label className="field">
        <span>name</span>
        <input value={draft.displayName} onChange={(e) => setDraft({ ...draft, displayName: e.target.value })} />
      </label>

      <label className="field">
        <span>ek line</span>
        <input value={draft.tagline} onChange={(e) => setDraft({ ...draft, tagline: e.target.value })} />
      </label>

      <div className="field">
        <span>chhobi</span>
        <div className="pe-photo-row">
          <span className="pe-photo">
            {draft.photo ? <img src={draft.photo} alt="" /> : <span>{PEOPLE[draft.member].initial}</span>}
          </span>
          <label className="btn-ghost">
            <IconUpload width={13} height={13} />
            {photoBusy ? 'upload…' : 'chhobi bodlo'}
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={async (e) => {
                const files = Array.from(e.target.files ?? []);
                e.target.value = '';
                if (!files.length) return;
                setPhotoBusy(true);
                try {
                  const url = await onUpload(files);
                  setDraft((d) => ({ ...d, photo: url }));
                } finally {
                  setPhotoBusy(false);
                }
              }}
            />
          </label>
        </div>
      </div>

      {draft.sections.map((section) => (
        <div className="pe-section" key={section.id}>
          <p className="pe-section-title">{section.title}</p>
          {section.fields.map((field) => (
            <div className="pe-field" key={field.id}>
              <input
                className="pe-label"
                value={field.label}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    sections: d.sections.map((s) =>
                      s.id === section.id
                        ? { ...s, fields: s.fields.map((f) => (f.id === field.id ? { ...f, label: e.target.value } : f)) }
                        : s,
                    ),
                  }))
                }
                aria-label="Field label"
              />
              <textarea
                className="pe-value"
                value={field.value}
                rows={field.kind === 'list' || field.kind === 'long' ? 3 : 1}
                onChange={(e) => patchField(section.id, field.id, e.target.value)}
                aria-label={field.label}
              />
              <button className="pe-del" onClick={() => removeField(section.id, field.id)} aria-label="Remove field">
                <IconTrash width={12} height={12} />
              </button>
            </div>
          ))}
          <button className="pe-add" onClick={() => addField(section.id)}>
            <IconPlus width={12} height={12} /> notun line
          </button>
        </div>
      ))}

      <div className="sheet-actions">
        <button className="btn-ghost" onClick={onCancel}>
          thaki
        </button>
        <button
          className="btn-primary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onSave(draft);
            } finally {
              setBusy(false);
            }
          }}
        >
          <IconCheck width={14} height={14} />
          {busy ? 'rakhchi…' : 'Save koro'}
        </button>
      </div>
    </motion.div>
  );
}
