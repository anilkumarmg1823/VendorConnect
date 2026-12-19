import { useCallback, useEffect, useState } from 'react';
import { Power, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ErrorAlert, LoadingSpinner } from '@/components/ui/states';
import { api, getErrorMessage } from '@/services/api';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { addToast } from '@/store/uiSlice';
import type { User } from '@/types';

export function AdminUsersPage() {
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector((s) => s.auth.user);
  const [users, setUsers] = useState<User[]>([]);
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/users', {
        params: {
          ...(role ? { role } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      });
      setUsers(res.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [role, search]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleStatus = async (user: User) => {
    try {
      await api.patch(`/admin/users/${user.id}/status`, { isActive: !user.isActive });
      dispatch(
        addToast({
          title: `${user.name} ${user.isActive ? 'deactivated' : 'activated'}`,
          variant: 'success',
        })
      );
      load();
    } catch (err) {
      dispatch(addToast({ title: 'Failed', description: getErrorMessage(err), variant: 'error' }));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-charcoal">User Account Management</h1>
        <p className="text-sm text-gray-500">Activate or deactivate customer and vendor accounts.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or email..." className="pl-9" />
        </div>
        <select
          aria-label="Filter users by role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm"
        >
          <option value="">All Roles</option>
          <option value="CUSTOMER">Customers</option>
          <option value="VENDOR">Vendors</option>
          <option value="ADMIN">Admins</option>
        </select>
      </div>

      {error && <ErrorAlert message={error} onRetry={load} />}

      {loading ? (
        <LoadingSpinner label="Loading users..." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-emerald-950/10 bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-emerald-50/70 text-xs font-bold uppercase text-primary-dark">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-bold text-charcoal">
                    {u.name}
                    {u.vendor && <p className="text-xs font-normal text-gray-500">{u.vendor.shopName}</p>}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${u.isActive ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-700'}`}>
                      {u.isActive ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.id !== currentUser?.id && (
                      <Button size="sm" variant={u.isActive ? 'outline' : 'default'} onClick={() => toggleStatus(u)}>
                        <Power className="h-3.5 w-3.5" />
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
