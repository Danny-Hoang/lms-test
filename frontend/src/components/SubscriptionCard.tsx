import type { SubscriptionDetails } from '../types';
import {
  formatDate,
  getSubscriptionProgress,
  getSubscriptionRemainingSessions,
  getSubscriptionStatus,
} from '../lib/school';

interface SubscriptionCardProps {
  subscription: SubscriptionDetails;
  onUseSession: (subscriptionId: number) => Promise<void> | void;
  isUpdating?: boolean;
}

function getStatusMeta(subscription: SubscriptionDetails) {
  const status = getSubscriptionStatus(subscription);
  const remainingSessions = getSubscriptionRemainingSessions(subscription);
  const progress = getSubscriptionProgress(subscription);
  const isActive = status === 'ACTIVE';

  return {
    status,
    remainingSessions,
    progress,
    isActive,
  };
}

function getProgressText(progress: number) {
  if (progress <= 0) {
    return 'Chưa dùng buổi nào';
  }

  if (progress >= 100) {
    return 'Đã dùng hết';
  }

  return `Đã dùng ${progress}%`;
}

export default function SubscriptionCard({
  subscription,
  onUseSession,
  isUpdating = false,
}: SubscriptionCardProps) {
  const { status, remainingSessions, progress, isActive } = getStatusMeta(subscription);
  const studentLabel = subscription.student?.name
    ? `${subscription.student.name} • #${subscription.studentId}`
    : `Mã học viên #${subscription.studentId}`;
  const canUseSession = isActive && remainingSessions > 0 && !isUpdating;

  return (
    <article
      className={`card overflow-hidden border shadow-sm transition-transform duration-200 ${
        isActive
          ? 'border-emerald-100 bg-white hover:-translate-y-0.5 hover:shadow-md'
          : 'border-rose-100 bg-rose-50/70'
      }`}
    >
      <div
        className={`h-1.5 ${
          isActive
            ? 'bg-gradient-to-r from-emerald-400 via-indigo-500 to-cyan-500'
            : 'bg-gradient-to-r from-rose-400 to-amber-400'
        }`}
      />

      <div className="space-y-5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={isActive ? 'badge-green' : 'badge-red'}>
                {isActive ? 'Đang hiệu lực' : 'Hết hạn'}
              </span>
              <span className="badge-slate">ID #{subscription.id}</span>
            </div>
            <h3 className="mt-3 text-xl font-semibold tracking-tight text-slate-950">
              {subscription.packageName}
            </h3>
            <p className="mt-1 text-sm text-slate-600">{studentLabel}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-right">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">
              Còn lại
            </p>
            <p className="mt-1 text-2xl font-semibold text-slate-950">
              {remainingSessions}
              <span className="ml-1 text-sm font-medium text-slate-500">
                / {subscription.totalSessions}
              </span>
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-500">
              Bắt đầu
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {formatDate(subscription.startDate)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-500">
              Kết thúc
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {formatDate(subscription.endDate)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-500">
              Mức sử dụng
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">{getProgressText(progress)}</p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>Tiến độ sử dụng</span>
            <span className="font-medium text-slate-900">
              {subscription.usedSessions}/{subscription.totalSessions} buổi
            </span>
          </div>
          <div
            className="h-3 overflow-hidden rounded-full bg-slate-100"
            aria-label="Tiến độ sử dụng gói học"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            role="progressbar"
          >
            <div
              className={`h-full rounded-full ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-400'
                  : 'bg-gradient-to-r from-rose-400 to-amber-400'
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-slate-600">
            <span className="font-medium text-slate-900">{status === 'ACTIVE' ? 'Hoạt động' : 'Đã khóa'}</span>
            <span className="mx-2 text-slate-300">•</span>
            <span>{remainingSessions > 0 ? 'Còn buổi để dùng' : 'Không còn buổi'}</span>
          </div>

          <button
            type="button"
            className="btn-primary inline-flex items-center justify-center gap-2 sm:min-w-40"
            onClick={() => onUseSession(subscription.id)}
            disabled={!canUseSession}
          >
            {isUpdating ? 'Đang cập nhật...' : 'Dùng 1 buổi'}
          </button>
        </div>
      </div>
    </article>
  );
}
