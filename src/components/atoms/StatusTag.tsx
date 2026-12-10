import { Tag } from '@carbon/react';
import { STATUS_TAG_TYPE } from '../../constants';

export interface StatusTagProps {
  status: string;
  size?: 'sm' | 'md' | 'lg';
}

export default function StatusTag({ status, size = 'md' }: StatusTagProps) {
  return (
    <Tag type={STATUS_TAG_TYPE[status] || 'gray'} size={size}>
      {status}
    </Tag>
  );
}
