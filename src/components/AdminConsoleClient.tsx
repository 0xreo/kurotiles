'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { AdminDashboardData, AdminUserRecord, PurgeUserResult } from '@/lib/admin';
import { MAX_USER_MEDIA_ASSETS } from '@/lib/schemas';
import { KurotilesLogo } from './KurotilesLogo';
import { Toast, ToastState } from './Toast';

interface AdminConsoleClientProps {
  initialData: AdminDashboardData;
  currentAdminId: string;
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

function formatProviderLabel(provider: string): string {
  if (provider === 'google') {
    return 'Google';
  }
  if (provider === 'github') {
    return 'GitHub';
  }
  return provider;
}

export function AdminConsoleClient({
  initialData,
  currentAdminId,
}: AdminConsoleClientProps) {
  const [data, setData] = useState<AdminDashboardData>(initialData);
  const [query, setQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [purgeTarget, setPurgeTarget] = useState<AdminUserRecord | null>(null);
  const [confirmText, setConfirmText] = useState('');
  const [purgeError, setPurgeError] = useState<string | null>(null);
  const [isPurging, setIsPurging] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  function showToast(message: string, tone: ToastState['tone'] = 'success') {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }

  const filteredUsers = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return data.users;
    }
    return data.users.filter((record) => {
      const emailMatch = record.email.toLowerCase().includes(trimmed);
      const nameMatch = record.name.toLowerCase().includes(trimmed);
      const handle = record.profile?.username.toLowerCase() ?? '';
      const handleMatch =
        handle.includes(trimmed) || `@${handle}`.includes(trimmed);
      return emailMatch || nameMatch || handleMatch;
    });
  }, [data.users, query]);

  async function handleRefresh() {
    if (isRefreshing) {
      return;
    }
    setIsRefreshing(true);
    try {
      const response = await fetch('/api/admin/users', { cache: 'no-store' });
      if (!response.ok) {
        throw new Error('Unable to refresh dashboard.');
      }
      const next = (await response.json()) as AdminDashboardData;
      setData(next);
      showToast('Refreshed');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to refresh.', 'error');
    } finally {
      setIsRefreshing(false);
    }
  }

  function openPurgeModal(record: AdminUserRecord) {
    setPurgeTarget(record);
    setConfirmText('');
    setPurgeError(null);
  }

  function closePurgeModal() {
    if (isPurging) {
      return;
    }
    setPurgeTarget(null);
    setConfirmText('');
    setPurgeError(null);
  }

  const expectedConfirm = purgeTarget
    ? purgeTarget.profile?.username ?? purgeTarget.email
    : '';
  const canConfirmPurge =
    Boolean(purgeTarget) &&
    confirmText.trim().toLowerCase() === expectedConfirm.toLowerCase() &&
    !isPurging;

  async function handleConfirmPurge(event: React.FormEvent) {
    event.preventDefault();
    if (!purgeTarget || !canConfirmPurge) {
      return;
    }
    setIsPurging(true);
    setPurgeError(null);
    try {
      const response = await fetch(
        `/api/admin/users/${encodeURIComponent(purgeTarget.id)}`,
        {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ confirm: confirmText.trim() }),
        }
      );
      if (!response.ok) {
        const errBody = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || 'Unable to purge user.');
      }
      const result = (await response.json()) as PurgeUserResult;
      const hadProfile = Boolean(purgeTarget.profile);
      const removedMedia = Math.max(result.deletedMediaCount, purgeTarget.mediaCount);

      setData((prev) => ({
        stats: {
          totalUsers: Math.max(0, prev.stats.totalUsers - 1),
          totalProfiles: hadProfile
            ? Math.max(0, prev.stats.totalProfiles - 1)
            : prev.stats.totalProfiles,
          totalMediaAssets: Math.max(0, prev.stats.totalMediaAssets - removedMedia),
          unboardedUsers: hadProfile
            ? prev.stats.unboardedUsers
            : Math.max(0, prev.stats.unboardedUsers - 1),
        },
        users: prev.users.filter((item) => item.id !== purgeTarget.id),
      }));

      setPurgeTarget(null);
      setConfirmText('');
      showToast(
        result.deletedUsername
          ? `Purged @${result.deletedUsername}`
          : `Purged ${result.deletedEmail}`
      );
    } catch (err) {
      setPurgeError(err instanceof Error ? err.message : 'Unable to purge user.');
    } finally {
      setIsPurging(false);
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#FAFAFB] text-[#0F0F11]">
      <Toast toast={toast} />

      <header className="max-w-[1160px] mx-auto px-4 sm:px-8 pt-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-[14px] font-bold tracking-[-0.02em] text-zinc-900 hover:opacity-80 transition-opacity"
          >
            <KurotilesLogo size="sm" />
            <span>Kurotiles</span>
          </Link>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-zinc-900 text-white text-[11px] font-semibold">
            <ShieldCheck className="w-3 h-3" />
            <span>Admin</span>
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-black/8 hover:border-black/15 text-[12.5px] font-semibold text-zinc-700 hover:text-zinc-950 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <Link
            href="/"
            className="text-[13px] font-medium text-zinc-500 hover:text-zinc-900 transition-colors whitespace-nowrap"
          >
            Home
          </Link>
        </div>
      </header>

      <main className="max-w-[1160px] mx-auto px-4 sm:px-8 pt-8 pb-20">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-[22px] bg-white border border-black/6 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-5">
            <p className="text-[12px] font-semibold text-zinc-500">Total Users</p>
            <p className="mt-1.5 text-[30px] font-extrabold tracking-[-0.03em] tabular-nums text-[#0F0F11]">
              {data.stats.totalUsers}
            </p>
          </div>
          <div className="rounded-[22px] bg-white border border-black/6 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-5">
            <p className="text-[12px] font-semibold text-zinc-500">Live Profiles</p>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <p className="text-[30px] font-extrabold tracking-[-0.03em] tabular-nums text-[#0F0F11]">
                {data.stats.totalProfiles}
              </p>
              <span className="text-[12px] font-medium text-zinc-400 tabular-nums">
                {data.stats.unboardedUsers} pending
              </span>
            </div>
          </div>
          <div className="rounded-[22px] bg-white border border-black/6 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-5">
            <p className="text-[12px] font-semibold text-zinc-500">Uploaded Media Assets</p>
            <p className="mt-1.5 text-[30px] font-extrabold tracking-[-0.03em] tabular-nums text-[#0F0F11]">
              {data.stats.totalMediaAssets}
            </p>
          </div>
        </div>

        <section className="mt-6 rounded-[24px] bg-white border border-black/6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by email, name, or @username"
                aria-label="Search users"
                className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-[13.5px] text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:border-zinc-900 focus:outline-none transition-colors"
              />
            </div>
            <p className="text-[12.5px] font-medium text-zinc-400 tabular-nums">
              {filteredUsers.length} of {data.users.length} loaded
            </p>
          </div>

          {filteredUsers.length === 0 ? (
            <div className="py-14 px-6 text-center text-[14px] text-zinc-500">
              No users match your search.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {filteredUsers.map((record) => {
                const isSelf = record.id === currentAdminId;
                return (
                  <div
                    key={record.id}
                    className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-zinc-50/60 transition-colors"
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-zinc-100 border border-black/6 shrink-0 flex items-center justify-center text-[13px] font-bold text-zinc-700">
                        {record.image ? (
                          <img
                            src={record.image}
                            alt={record.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          record.name.slice(0, 1).toUpperCase() || 'K'
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[14px] font-bold text-zinc-900 truncate">
                            {record.name}
                          </span>
                          {record.profile ? (
                            <a
                              href={`/${record.profile.username}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-100 hover:bg-zinc-200 text-[12px] font-semibold text-zinc-800 transition-colors"
                            >
                              <span>@{record.profile.username}</span>
                              <ExternalLink className="w-3 h-3 text-zinc-500" />
                            </a>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200/80 text-[11.5px] font-medium text-amber-800">
                              Onboarding pending
                            </span>
                          )}
                        </div>
                        <p className="text-[12.5px] text-zinc-500 truncate mt-0.5">
                          {record.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:gap-4 sm:justify-end">
                      <div className="flex items-center gap-1.5">
                        {record.providers.map((provider) => (
                          <span
                            key={provider}
                            className="px-2 py-0.5 rounded-md bg-zinc-100 text-[11px] font-semibold text-zinc-600"
                          >
                            {formatProviderLabel(provider)}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center gap-3 text-[12px] text-zinc-500 tabular-nums">
                        <span>{record.profile ? `${record.profile.tileCount} tiles` : '0 tiles'}</span>
                        <span aria-hidden="true" className="text-zinc-300">·</span>
                        <span>
                          {record.mediaCount} / {MAX_USER_MEDIA_ASSETS} media
                        </span>
                        <span aria-hidden="true" className="text-zinc-300 hidden md:inline">·</span>
                        <span className="hidden md:inline">{formatDate(record.createdAt)}</span>
                      </div>

                      {isSelf ? (
                        <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-zinc-100 text-[12px] font-semibold text-zinc-700">
                          Admin (You)
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openPurgeModal(record)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-600 border border-rose-200 hover:border-rose-600 text-rose-700 hover:text-white text-[12px] font-semibold transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Purge</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {purgeTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="purge-modal-title"
        >
          <div onClick={closePurgeModal} className="absolute inset-0 bg-black/30" />

          <div className="relative z-10 w-full max-w-md rounded-3xl bg-white border border-black/8 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-zinc-100">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-rose-50 text-rose-600 inline-flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </span>
                <h2
                  id="purge-modal-title"
                  className="text-[17px] font-bold tracking-[-0.02em] text-zinc-900"
                >
                  Purge User Account
                </h2>
              </div>
              <button
                type="button"
                onClick={closePurgeModal}
                disabled={isPurging}
                aria-label="Close modal"
                className="w-8 h-8 rounded-full inline-flex items-center justify-center text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(event) => void handleConfirmPurge(event)} className="p-6 space-y-4">
              <div className="rounded-2xl bg-zinc-50 border border-zinc-200/80 p-4 text-[13px] text-zinc-700 space-y-1.5">
                <p className="font-semibold text-zinc-900">This permanently deletes:</p>
                <p>Account: {purgeTarget.email}</p>
                {purgeTarget.profile ? (
                  <p>Public page: kurotiles.app/{purgeTarget.profile.username}</p>
                ) : (
                  <p>Public page: None claimed</p>
                )}
                <p>UploadThing media: {purgeTarget.mediaCount} image(s)</p>
              </div>

              <div>
                <label
                  htmlFor="purge-confirm-input"
                  className="block text-[12.5px] font-semibold text-zinc-700 mb-1.5"
                >
                  Type <span className="font-bold text-zinc-950">{expectedConfirm}</span> to confirm
                </label>
                <input
                  id="purge-confirm-input"
                  type="text"
                  value={confirmText}
                  onChange={(event) => setConfirmText(event.target.value)}
                  placeholder={expectedConfirm}
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-[14px] text-zinc-900 focus:bg-white focus:border-zinc-900 focus:outline-none transition-colors"
                />
              </div>

              {purgeError ? (
                <p
                  role="alert"
                  className="text-[13px] font-medium text-rose-600 bg-rose-50 px-3.5 py-2 rounded-xl border border-rose-100"
                >
                  {purgeError}
                </p>
              ) : null}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closePurgeModal}
                  disabled={isPurging}
                  className="px-4 py-2 rounded-full text-[13px] font-semibold text-zinc-600 hover:bg-zinc-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!canConfirmPurge}
                  className="px-5 py-2 rounded-full text-[13px] font-semibold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {isPurging ? 'Purging...' : 'Permanently Purge User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
