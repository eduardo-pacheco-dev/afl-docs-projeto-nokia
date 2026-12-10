import { Loading } from '@carbon/react';

export interface ScreenLoaderProps {
  description: string;
}

export default function ScreenLoader({ description }: ScreenLoaderProps) {
  return (
    <div className="details-loading">
      <Loading description={description} withOverlay={false} />
    </div>
  );
}
