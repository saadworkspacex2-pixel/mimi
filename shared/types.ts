/**
 * Shared contract between the API and the app.
 * One source of truth for every shape that crosses the wire.
 */

export type Member = 'saad' | 'mimi';

export type MediaKind = 'image' | 'video' | 'audio';

export interface Media {
  id: string;
  kind: MediaKind;
  url: string;
  name: string;
  /** bytes, when known */
  size?: number;
}

export type ReactionKind = 'love' | 'hug' | 'wow' | 'haha';

export interface Comment {
  id: string;
  author: Member;
  text: string;
  createdAt: string;
}

export interface Post {
  id: string;
  author: Member;
  text: string;
  media: Media[];
  createdAt: string;
  reactions: Record<ReactionKind, Member[]>;
  comments: Comment[];
}

export interface Diary {
  id: string;
  author: Member;
  title: string;
  /** plain text, for previews and search */
  body: string;
  /** rich text, sanitised on the server */
  bodyHtml: string;
  /** yyyy-mm-dd */
  date: string;
  mood: string;
  media: Media[];
  createdAt: string;
}

export interface Dare {
  id: string;
  from: Member;
  to: Member;
  text: string;
  done: boolean;
  createdAt: string;
  doneAt?: string;
}

/* ------------------------------------------------------------------ profile */

export type FieldKind = 'text' | 'long' | 'list';

export interface ProfileField {
  id: string;
  label: string;
  value: string;
  /** how the value should be presented */
  kind: FieldKind;
}

export interface ProfileSection {
  id: string;
  /** section title, e.g. "Identity" */
  title: string;
  /** the small line above the title */
  kicker: string;
  /** which drawing sits beside the title */
  icon: 'spark' | 'wave' | 'book' | 'calendar' | 'heart' | 'phone';
  fields: ProfileField[];
}

export interface Profile {
  member: Member;
  displayName: string;
  tagline: string;
  /** a photo url, or empty for the coded plate */
  photo: string;
  /** a tight square crop for small faces; falls back to `photo` */
  avatar: string;
  sections: ProfileSection[];
  updatedAt: string;
}

export interface State {
  posts: Post[];
  diaries: Diary[];
  dares: Dare[];
  profiles: Record<Member, Profile>;
}

export interface PersonMeta {
  id: Member;
  name: string;
  initial: string;
  colour: string;
}

export const PEOPLE: Record<Member, PersonMeta> = {
  saad: { id: 'saad', name: 'Saad', initial: 'S', colour: '#5e091a' },
  mimi: { id: 'mimi', name: 'Mimi', initial: 'M', colour: '#b14a62' },
};

export const REACTIONS: { id: ReactionKind; label: string }[] = [
  { id: 'love', label: 'love' },
  { id: 'hug', label: 'hug' },
  { id: 'wow', label: 'wow' },
  { id: 'haha', label: 'haha' },
];

export const MOODS = [
  'missing you',
  'soft',
  'silly',
  'heavy',
  'grateful',
  'in love',
  'tired',
  'hopeful',
] as const;

export type Mood = (typeof MOODS)[number];

export const MEMBERS: Member[] = ['saad', 'mimi'];

export const other = (m: Member): Member => (m === 'saad' ? 'mimi' : 'saad');
