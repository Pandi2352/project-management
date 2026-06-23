import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  isLoading = false,
  onConfirm,
  onCancel,
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onCancel} title={title} size="sm">
      <div className="flex items-start gap-4">
        <div
          className={`shrink-0 rounded-full p-2.5 ${
            variant === 'danger'
              ? 'bg-red-50 text-red-500'
              : 'bg-primary-glow/15 text-primary'
          }`}
        >
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="text-sm text-slate-600 leading-relaxed pt-1">
          {message}
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-6">
        <Button variant="ghost" onClick={onCancel} type="button" disabled={isLoading}>
          {cancelLabel}
        </Button>
        <Button
          variant={variant === 'danger' ? 'primary' : 'primary'}
          onClick={onConfirm}
          type="button"
          isLoading={isLoading}
          className={
            variant === 'danger'
              ? 'bg-red-600 hover:bg-red-700 focus:ring-red-500/40'
              : ''
          }
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
};
