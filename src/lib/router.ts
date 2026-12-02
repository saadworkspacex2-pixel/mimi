import { useCallback, useEffect, useState } from 'react';
import type { Member } from '../../shared/types';

export type Route =
  | { name: 'home' }
  | { name: 'diary'; id: string }
  | { name: 'profile'; member: Member }
  | { name: 'notfound'; path: string };

const EVENT = 'heartspace:navigate';

/** where the app is mounted, so the same code works at / and at /app/ */
export function basePath(): string {
  const path = location.pathname;
  const at = path.indexOf('/app');
  if (at >= 0) return path.slice(0, at) + '/app';
  return '';
}

export function toPath(path: string): string {
  return `${basePath()}${path}`;
}

export function parse(pathname: string): Route {
  let rest = pathname;
  const at = rest.indexOf('/app');
  if (at >= 0) rest = rest.slice(at + 4);
  rest = rest.replace(/^\/+|\/+$/g, '');

  if (!rest) return { name: 'home' };
  const [head, tail] = rest.split('/');
  if (head === 'diary' && tail) return { name: 'diary', id: decodeURIComponent(tail) };
  if ((head === 'u' || head === 'profile') && (tail === 'saad' || tail === 'mimi')) {
    return { name: 'profile', member: tail };
  }
  return { name: 'notfound', path: pathname };
}

export function navigate(path: string, replace = false): void {
  const url = toPath(path);
  if (url === location.pathname + location.search) return;
  if (replace) history.replaceState({}, '', url);
  else history.pushState({}, '', url);
  window.dispatchEvent(new Event(EVENT));
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
}

export function useRouter(): { route: Route; go: (path: string, replace?: boolean) => void; back: () => void } {
  const [route, setRoute] = useState<Route>(() => parse(location.pathname));

  useEffect(() => {
    const sync = () => setRoute(parse(location.pathname));
    window.addEventListener('popstate', sync);
    window.addEventListener(EVENT, sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener(EVENT, sync);
    };
  }, []);

  const go = useCallback((path: string, replace = false) => navigate(path, replace), []);
  const back = useCallback(() => {
    if (history.length > 1) history.back();
    else navigate('/');
  }, []);

  return { route, go, back };
}
