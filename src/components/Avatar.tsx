import { createContext, useContext, type ReactNode } from 'react';
import { PEOPLE, type Member, type Profile, type State } from '../../shared/types';

/**
 * One pair of faces for the whole app: the photo a person put on their own
 * profile follows them everywhere (feed, comments, diary pages, dares).
 */
type Faces = Record<Member, string>;

const FaceContext = createContext<Faces>({ saad: '', mimi: '' });

export function FacesProvider({ profiles, children }: { profiles: State['profiles'] | null | undefined; children: ReactNode }) {
  const faces: Faces = {
    saad: facesOf(profiles?.saad),
    mimi: facesOf(profiles?.mimi),
  };
  return <FaceContext.Provider value={faces}>{children}</FaceContext.Provider>;
}

function facesOf(profile: Profile | undefined): string {
  if (!profile) return '';
  return profile.avatar || profile.photo || '';
}

export function useFace(member: Member): string {
  return useContext(FaceContext)[member] || '';
}

interface AvatarProps {
  member: Member;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  /** ring in the member's colour, for the "me" slots */
  ring?: boolean;
  className?: string;
  /** show a quiet lock dot: her page seen from his device */
  muted?: boolean;
}

export function Avatar({ member, size = 'md', ring = false, className = '', muted = false }: AvatarProps) {
  const face = useFace(member);
  const person = PEOPLE[member];
  return (
    <span
      className={`avatar ${size} ${member}${face ? ' has-face' : ''}${ring ? ' ring' : ''}${muted ? ' muted' : ''} ${className}`.trim()}
      title={person.name}
    >
      {face ? <img src={face} alt={person.name} loading="lazy" draggable={false} /> : <b>{person.initial}</b>}
    </span>
  );
}

/** a pair of overlapping faces, used in headers and empty states */
export function FacePair({ size = 'sm' }: { size?: AvatarProps['size'] }) {
  return (
    <span className="face-pair">
      <Avatar member="saad" size={size} />
      <Avatar member="mimi" size={size} />
    </span>
  );
}
