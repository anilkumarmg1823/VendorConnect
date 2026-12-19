import { LogOut } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';

interface LogoutConfirmModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function LogoutConfirmModal({
  open,
  onCancel,
  onConfirm,
}: LogoutConfirmModalProps) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title="Confirm Sign Out"
      description="Are you sure you want to sign out of your VendorConnect account?"
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
            <LogOut className="h-4 w-4" />
          </div>
          <p>
            You will need to sign in again to access your dashboard, enquiries, or shop console.
          </p>
        </div>

        <div className="flex justify-end gap-2.5 pt-1">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" onClick={onConfirm}>
            <LogOut className="h-4 w-4" />
            Yes, Sign Out
          </Button>
        </div>
      </div>
    </Modal>
  );
}
