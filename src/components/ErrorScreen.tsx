import React from 'react';
import Button from './Button';

interface ErrorScreenProps {
  title: string;
  message?: string | null;
  actionLabel: string;
  onAction: () => void;
  /** Optional second way out, shown next to the main action. */
  secondaryLabel?: string;
  onSecondary?: () => void;
}

const ErrorScreen: React.FC<ErrorScreenProps> = ({
  title,
  message,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
}) => (
  <div className="flex justify-center items-center min-h-screen bg-zinc-900">
    <div className="text-center text-white">
      <h2 className="text-2xl mb-4">{title}</h2>
      {message && <p className="text-gray-400 mb-4">{message}</p>}
      <div className="flex justify-center gap-3">
        <Button onClick={onAction}>{actionLabel}</Button>
        {onSecondary && <Button onClick={onSecondary}>{secondaryLabel}</Button>}
      </div>
    </div>
  </div>
);

export default ErrorScreen;
