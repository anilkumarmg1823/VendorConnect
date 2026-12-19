import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { api, getErrorMessage } from '@/services/api';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { addToast } from '@/store/uiSlice';
import type { Product } from '@/types';

interface EnquiryModalProps {
  open: boolean;
  onClose: () => void;
  vendorId: string;
  vendorName: string;
  product?: Product | null;
}

export function EnquiryModal({
  open,
  onClose,
  vendorId,
  vendorName,
  product,
}: EnquiryModalProps) {
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [subject, setSubject] = useState(
    product ? `Enquiry about ${product.name}` : `Enquiry for ${vendorName}`
  );
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onClose();
      navigate('/login');
      return;
    }
    if (message.trim().length < 5) {
      setError('Please enter at least 5 characters for your enquiry message.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await api.post('/enquiries', {
        vendorId,
        productId: product?.id || null,
        subject: subject.trim() || undefined,
        message: message.trim(),
      });
      dispatch(
        addToast({
          title: 'Enquiry sent!',
          description: `${vendorName} has been notified.`,
          variant: 'success',
        })
      );
      setMessage('');
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Send Enquiry to ${vendorName}`}
      description={product ? `Regarding: ${product.name} (₹${product.price}/${product.unit})` : 'Ask about availability, bulk quantity, or pickup time.'}
    >
      {!user ? (
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Please sign in with a customer account to send enquiries to local vendors.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={() => navigate('/login')}>Sign In</Button>
          </div>
        </div>
      ) : user.role !== 'CUSTOMER' ? (
        <div className="space-y-4">
          <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 p-3 rounded-lg">
            Only customer accounts can submit enquiries to vendors.
          </p>
          <div className="flex justify-end">
            <Button variant="outline" onClick={onClose}>Close</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="enq-subject">Subject</Label>
            <Input
              id="enq-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Pickup availability for 5 kg"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="enq-message">Message</Label>
            <Textarea
              id="enq-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask about freshness, quantity, pricing, or pickup timing..."
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Sending...' : 'Send Enquiry'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
