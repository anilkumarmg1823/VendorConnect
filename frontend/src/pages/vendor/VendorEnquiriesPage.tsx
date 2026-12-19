import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, MessageSquare, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState, ErrorAlert, LoadingSpinner } from '@/components/ui/states';
import { api, getErrorMessage } from '@/services/api';
import { useAppDispatch } from '@/hooks/useRedux';
import { addToast } from '@/store/uiSlice';
import { formatRelativeTime, getEnquiryStatusMeta } from '@/lib/utils';
import type { Enquiry, EnquiryStatus } from '@/types';

export function VendorEnquiriesPage() {
  const dispatch = useAppDispatch();
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/enquiries/vendor', {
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

  const handleReply = async (id: string, status: EnquiryStatus = 'RESPONDED') => {
    const message = (drafts[id] || '').trim();
    if (message.length < 2) return;
    try {
      await api.post(`/enquiries/${id}/respond`, { message, status });
      setDrafts((prev) => ({ ...prev, [id]: '' }));
      dispatch(addToast({ title: 'Response sent to customer!', variant: 'success' }));
      load();
    } catch (err) {
      dispatch(addToast({ title: 'Reply failed', description: getErrorMessage(err), variant: 'error' }));
    }
  };

  const handleStatusChange = async (id: string, status: EnquiryStatus) => {
    try {
      await api.patch(`/enquiries/${id}/status`, { status });
      dispatch(addToast({ title: `Marked as ${status}`, variant: 'success' }));
      load();
    } catch (err) {
      dispatch(addToast({ title: 'Update failed', description: getErrorMessage(err), variant: 'error' }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-charcoal">Customer Enquiries</h1>
          <p className="text-sm text-gray-500">Reply quickly to build trust with neighborhood shoppers.</p>
        </div>
        <select
          aria-label="Filter enquiries by status"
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
        <LoadingSpinner label="Loading customer enquiries..." />
      ) : enquiries.length === 0 ? (
        <EmptyState
          title="No enquiries found"
          description="Customer questions about availability, pickup timing, and bulk orders will appear here."
          icon={<MessageSquare className="h-6 w-6" />}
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
                      {enq.subject || (enq.product ? `Question about ${enq.product.name}` : 'General Enquiry')}
                    </h3>
                    <p className="text-xs text-gray-500">
                      From <span className="font-semibold text-charcoal">{enq.customer?.name}</span> ({enq.customer?.email}) • {formatRelativeTime(enq.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${st.className}`}>
                      {st.label}
                    </span>
                    {enq.status !== 'CLOSED' && (
                      <Button size="sm" variant="outline" onClick={() => handleStatusChange(enq.id, 'CLOSED')}>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Close
                      </Button>
                    )}
                  </div>
                </div>

                <div className="rounded-lg bg-gray-50 p-3 text-sm text-charcoal">{enq.message}</div>

                {enq.responses.length > 0 && (
                  <div className="space-y-2 border-l-2 border-emerald-200 pl-4">
                    {enq.responses.map((r) => (
                      <div key={r.id} className="rounded-lg bg-emerald-50/70 p-3 text-sm">
                        <p className="text-xs font-bold text-primary-dark">
                          {r.responder?.name} ({r.responder?.role}) • {formatRelativeTime(r.createdAt)}
                        </p>
                        <p className="mt-1">{r.message}</p>
                      </div>
                    ))}
                  </div>
                )}

                {enq.status !== 'CLOSED' && (
                  <div className="space-y-2 pt-1">
                    <Textarea
                      value={drafts[enq.id] || ''}
                      onChange={(e) => setDrafts((prev) => ({ ...prev, [enq.id]: e.target.value }))}
                      placeholder="Write your reply regarding price, quantity, or pickup time..."
                      className="min-h-[70px]"
                    />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => handleReply(enq.id, 'RESPONDED')}>
                        <Send className="h-3.5 w-3.5" />
                        Send Reply
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleReply(enq.id, 'CLOSED')}>
                        Reply &amp; Close
                      </Button>
                    </div>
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
