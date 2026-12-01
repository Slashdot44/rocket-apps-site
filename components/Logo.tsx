import { LOGO_VIEWBOX, MARK_PATH, WORD_PATH } from '@/lib/logo';

export default function Logo() {
  return (
    <svg viewBox={LOGO_VIEWBOX} width="171" height="24" aria-hidden="true" focusable="false">
      <path className="logo__mark" d={MARK_PATH} />
      <path className="logo__word" d={WORD_PATH} />
    </svg>
  );
}
