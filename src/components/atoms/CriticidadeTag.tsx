import { Tag } from '@carbon/react';
import { CRITICIDADE_TAG_TYPE } from '../../constants';

export interface CriticidadeTagProps {
  criticidade: string;
  size?: 'sm' | 'md' | 'lg';
}

export default function CriticidadeTag({
  criticidade,
  size = 'md',
}: CriticidadeTagProps) {
  return (
    <Tag
      type={CRITICIDADE_TAG_TYPE[criticidade] || 'outline'}
      size={size}
    >
      {criticidade}
    </Tag>
  );
}
