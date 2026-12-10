import type { ReactNode } from 'react';

export interface DetailItemProps {
  label: string;
  children?: ReactNode;
  wide?: boolean;
}

/**
 * Par rótulo/valor usado nas listas de detalhes.
 */
export default function DetailItem({
  label,
  children,
  wide = false,
}: DetailItemProps) {
  return (
    <div className={`details-item${wide ? ' details-item--wide' : ''}`}>
      <dt>{label}</dt>
      <dd>{children || '—'}</dd>
    </div>
  );
}
