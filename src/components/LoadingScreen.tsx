import React from 'react';
import type { LoadProgress } from '../types/iptv';
import { MyStreamFallback } from './MyStreamFallback';

interface LoadingScreenProps {
  progress: LoadProgress;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ progress }) => (
  <MyStreamFallback
    variant="splash"
    status="buffering"
    progress={progress.percent}
    message={progress.label}
  />
);
