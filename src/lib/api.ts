import type { Comment, Dare, Diary, Media, Member, Post, Profile, ReactionKind, State } from '../../shared/types';

const BASE = '/api';

/** thrown when the host has a HOUSE_KEY and this device has not said it yet */
export class LockedError extends Error {
  constructor() {
    super('locked');
    this.name = 'LockedError';
  }
}

async function json<T>(res: Response): Promise<T> {
  if (res.status === 401) throw new LockedError();
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`${res.status} ${res.statusText} ${detail}`.trim());
  }
  return (await res.json()) as T;
}

export const api = {
  state: (): Promise<State> => fetch(`${BASE}/state`).then((r) => json<State>(r)),

  /** say the shared word; the server answers with a year long cookie */
  unlock(key: string): Promise<{ ok: boolean }> {
    return fetch(`${BASE}/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key }),
    }).then((r) => json<{ ok: boolean }>(r));
  },

  createPost(input: { author: Member; text: string; files: File[] }): Promise<Post> {
    const form = new FormData();
    form.set('author', input.author);
    form.set('text', input.text);
    input.files.forEach((f) => form.append('files', f));
    return fetch(`${BASE}/posts`, { method: 'POST', body: form }).then((r) => json<Post>(r));
  },

  react(postId: string, member: Member, kind: ReactionKind): Promise<Post> {
    return fetch(`${BASE}/posts/${postId}/react`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ member, kind }),
    }).then((r) => json<Post>(r));
  },

  comment(postId: string, author: Member, text: string): Promise<Post> {
    return fetch(`${BASE}/posts/${postId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ author, text }),
    }).then((r) => json<Post>(r));
  },

  removePost(postId: string): Promise<{ ok: boolean }> {
    return fetch(`${BASE}/posts/${postId}`, { method: 'DELETE' }).then((r) => json<{ ok: boolean }>(r));
  },

  upload(files: File[]): Promise<Media[]> {
    const form = new FormData();
    files.forEach((f) => form.append('files', f));
    return fetch(`${BASE}/upload`, { method: 'POST', body: form }).then((r) => json<Media[]>(r));
  },

  saveProfile(member: Member, profile: Profile): Promise<Profile> {
    return fetch(`${BASE}/profiles/${member}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    }).then((r) => json<Profile>(r));
  },

  createDiary(input: {
    author: Member;
    title: string;
    body: string;
    bodyHtml: string;
    date: string;
    mood: string;
    files: File[];
  }): Promise<Diary> {
    const form = new FormData();
    form.set('author', input.author);
    form.set('title', input.title);
    form.set('body', input.body);
    form.set('bodyHtml', input.bodyHtml);
    form.set('date', input.date);
    form.set('mood', input.mood);
    input.files.forEach((f) => form.append('files', f));
    return fetch(`${BASE}/diaries`, { method: 'POST', body: form }).then((r) => json<Diary>(r));
  },

  removeDiary(id: string): Promise<{ ok: boolean }> {
    return fetch(`${BASE}/diaries/${id}`, { method: 'DELETE' }).then((r) => json<{ ok: boolean }>(r));
  },

  createDare(input: { from: Member; to: Member; text: string }): Promise<Dare> {
    return fetch(`${BASE}/dares`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }).then((r) => json<Dare>(r));
  },

  setDare(id: string, done: boolean): Promise<Dare> {
    return fetch(`${BASE}/dares/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done }),
    }).then((r) => json<Dare>(r));
  },

  removeDare(id: string): Promise<{ ok: boolean }> {
    return fetch(`${BASE}/dares/${id}`, { method: 'DELETE' }).then((r) => json<{ ok: boolean }>(r));
  },
};

export type { Comment, Dare, Diary, Media, Member, Post, Profile, ReactionKind, State };
