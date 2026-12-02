/**
 * A small voice-note recorder: press once to start, again to stop. Returns a
 * File ready for the same upload path as any other media.
 */

export interface Recorder {
  stop: () => Promise<File | null>;
  cancel: () => void;
  seconds: () => number;
}

export async function startRecording(): Promise<Recorder> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('This browser cannot record audio.');
  }
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('This browser cannot record audio.');
  }

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const preferred = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
  const mime = preferred.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';
  const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  const chunks: BlobPart[] = [];
  const started = Date.now();

  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  recorder.start(250);

  const release = () => stream.getTracks().forEach((t) => t.stop());

  return {
    seconds: () => Math.round((Date.now() - started) / 1000),
    cancel() {
      try {
        recorder.stop();
      } catch {
        /* already stopped */
      }
      release();
    },
    stop() {
      return new Promise<File | null>((resolve) => {
        recorder.onstop = () => {
          release();
          if (!chunks.length) return resolve(null);
          const type = recorder.mimeType || 'audio/webm';
          const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';
          const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, '');
          resolve(new File(chunks, `voice-${stamp}.${ext}`, { type }));
        };
        try {
          recorder.stop();
        } catch {
          release();
          resolve(null);
        }
      });
    },
  };
}
