import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState, ErrorAlert, LoadingSpinner } from '@/components/ui/states';
import { api, getErrorMessage } from '@/services/api';
import { useAppDispatch } from '@/hooks/useRedux';
import { addToast } from '@/store/uiSlice';
import { formatRelativeTime, getEnquiryStatusMeta } from '@/lib/utils';
import type { Enquiry } from '@/types';

export function CustomerEnquiriesPage() {
  const dispatch = useAppDispatch();
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/enquiries/my', {
        params: statusFilter ? { status: statusFilter } : {},
      });
      setEnquiries(res.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const sendFollowUp = async (enquiryId: string) => {
    const message = (replyDrafts[enquiryId] || '').trim();
    if (message.length < 2) return;
    try {
      await api.post(`/enquiries/${enquiryId}/respond`, { message });
      setReplyDrafts((prev) => ({ ...prev, [enquiryId]: '' }));
      dispatch(addToast({ title: 'Follow-up sent', variant: 'success' }));
      load();
    } catch (err) {
      dispatch(addToast({ title: 'Failed to send reply', description: getErrorMessage(err), variant: 'error' }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-charcoal">My Enquiries</h1>
          <p className="text-sm text-gray-500">Full conversation history with local vendors.</p>
        </div>
        <select
          aria-label="Filter enquiry status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="RESPONDED">Responded</option>
          <option value="CLOSED">Closed</option>
        </select>
      </div>

      {error && <ErrorAlert message={error} onRetry={load} />}

      {loading ? (
        <LoadingSpinner label="Loading your enquiries..." />
      ) : enquiries.length === 0 ? (
        <EmptyState
          title="No enquiries found"
          description="Browse the marketplace and click Enquire on any product to start a conversation."
          icon={<MessageSquare className="h-6 w-6" />}
          action={<Button asChild><Link to="/marketplace">Go to Marketplace</Link></Button>}
        />
      ) : (
        <div className="space-y-4">
          {enquiries.map((enq) => {
            const st = getEnquiryStatusMeta(enq.status);
            return (
              <div key={enq.id} className="rounded-xl border border-emerald-950/10 bg-white p-5 shadow-card space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-charcoal">
                      {enq.subject || (enq.product ? `Enquiry: ${enq.product.name}` : 'Vendor Enquiry')}
                    </h3>
                    <p className="text-xs text-gray-500">
                      To{' '}
                      <Link to={`/vendors/${enq.vendorId}`} className="font-semibold text-primary hover:underline">
                        {enq.vendor?.shopName}
                      </Link>{' '}
                      • {formatRelativeTime(enq.createdAt)}
                    </p>
                  </div>
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${st.className}`}>
                    {st.label}
                  </span>
                </div>

                <div className="rounded-lg bg-gray-50 p-3 text-sm text-charcoal">{enq.message}</div>

                {enq.responses.length > 0 && (
                  <div className="space-y-2 border-l-2 border-emerald-200 pl-4">
                    {enq.responses.map((r) => (
                      <div key={r.id} className="rounded-lg bg-emerald-50/70 p-3 text-sm">
                        <p className="text-xs font-bold text-primary-dark">
                          {r.responder?.name || 'User'} ({r.responder?.role}) • {formatRelativeTime(r.createdAt)}
                        </p>
                        <p className="mt-1 text-charcoal">{r.message}</p>
                      </div>
                    ))}
                  </div>
                )}

                {enq.status !== 'CLOSED' && (
                  <div className="flex gap-2 pt-1">
                    <Input
                      value={replyDrafts[enq.id] || ''}
                      onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [enq.id]: e.target.value }))}
                      placeholder="Write a follow-up message..."
                      className="h-9"
                    />
                    <Button size="sm" onClick={() => sendFollowUp(enq.id)}>
                      <Send className="h-3.5 w-3.5" />
                      Send
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
