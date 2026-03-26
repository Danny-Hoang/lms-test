import { useState, type FormEvent } from 'react';
import { subscriptionApi, getApiErrorMessage } from '../api/client';
import SubscriptionCard from '../components/SubscriptionCard';
import { useToast } from '../components/ToastProvider';
import type { CreateSubscriptionDto, SubscriptionDetails } from '../types';

type FormValues = {
  studentId: string;
  packageName: string;
  startDate: string;
  endDate: string;
  totalSessions: string;
};

type FormErrors = Partial<Record<keyof FormValues, string>>;

const initialFormValues: FormValues = {
  studentId: '',
  packageName: '',
  startDate: '',
  endDate: '',
  totalSessions: '',
};

function formatFriendlyDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('vi-VN').format(date);
}

function translateError(error: unknown, fallback: string) {
  const message = getApiErrorMessage(error, fallback);
  const normalized = message.toLowerCase();

  if (normalized.includes('not found')) {
    return 'Không tìm thấy gói học với ID này.';
  }

  if (normalized.includes('invalid') && normalized.includes('id')) {
    return 'ID gói học phải là số nguyên dương.';
  }

  if (normalized.includes('expired')) {
    return 'Gói học đã hết hạn, không thể tiếp tục sử dụng.';
  }

  if (normalized.includes('remaining') || normalized.includes('session')) {
    return 'Gói học đã hết buổi để sử dụng.';
  }

  if (normalized.includes('required')) {
    return 'Vui lòng nhập đầy đủ thông tin.';
  }

  return message;
}

function validateForm(values: FormValues): FormErrors {
  const errors: FormErrors = {};

  if (!values.studentId.trim()) {
    errors.studentId = 'Vui lòng nhập ID học viên.';
  } else if (!/^\d+$/.test(values.studentId.trim()) || Number(values.studentId) <= 0) {
    errors.studentId = 'ID học viên phải là số nguyên dương.';
  }

  if (!values.packageName.trim()) {
    errors.packageName = 'Vui lòng nhập tên gói học.';
  }

  if (!values.startDate) {
    errors.startDate = 'Vui lòng chọn ngày bắt đầu.';
  }

  if (!values.endDate) {
    errors.endDate = 'Vui lòng chọn ngày kết thúc.';
  }

  if (values.startDate && values.endDate && values.endDate < values.startDate) {
    errors.endDate = 'Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.';
  }

  if (!values.totalSessions.trim()) {
    errors.totalSessions = 'Vui lòng nhập tổng số buổi.';
  } else if (!/^\d+$/.test(values.totalSessions.trim()) || Number(values.totalSessions) <= 0) {
    errors.totalSessions = 'Tổng số buổi phải là số nguyên dương.';
  }

  return errors;
}

function buildPayload(values: FormValues): CreateSubscriptionDto {
  return {
    studentId: Number(values.studentId),
    packageName: values.packageName.trim(),
    startDate: values.startDate,
    endDate: values.endDate,
    totalSessions: Number(values.totalSessions),
  };
}

export default function SubscriptionsPage() {
  const toast = useToast();
  const [formValues, setFormValues] = useState<FormValues>(initialFormValues);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [isCreating, setIsCreating] = useState(false);
  const [searchId, setSearchId] = useState('');
  const [searchError, setSearchError] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isUpdatingSession, setIsUpdatingSession] = useState(false);
  const [activeSubscription, setActiveSubscription] = useState<SubscriptionDetails | null>(null);
  const [lastLookupId, setLastLookupId] = useState<number | null>(null);

  const updateField = <K extends keyof FormValues>(field: K, value: FormValues[K]) => {
    setFormValues((current) => ({ ...current, [field]: value }));
    setFormErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors = validateForm(formValues);
    setFormErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsCreating(true);

    try {
      const created = await subscriptionApi.create(buildPayload(formValues));
      setActiveSubscription(created);
      setLastLookupId(created.id);
      setSearchId(String(created.id));
      toast.success(
        'Tạo gói học thành công',
        `Đã tạo gói #${created.id} cho học viên #${created.studentId}.`
      );
      setFormValues(initialFormValues);
      setFormErrors({});
    } catch (error) {
      toast.error(
        'Không thể tạo gói học',
        translateError(error, 'Không thể tạo gói học. Vui lòng thử lại.')
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalized = searchId.trim();
    if (!normalized) {
      setSearchError('Vui lòng nhập ID gói học.');
      return;
    }

    if (!/^\d+$/.test(normalized) || Number(normalized) <= 0) {
      setSearchError('ID gói học phải là số nguyên dương.');
      return;
    }

    setSearchError('');
    setIsSearching(true);

    try {
      const subscription = await subscriptionApi.getById(Number(normalized));
      setActiveSubscription(subscription);
      setLastLookupId(subscription.id);
      toast.success(
        'Tra cứu thành công',
        `Đã tải gói học #${subscription.id} cho học viên #${subscription.studentId}.`
      );
    } catch (error) {
      setActiveSubscription(null);
      setLastLookupId(null);
      toast.error(
        'Không tìm thấy gói học',
        translateError(error, 'Không tìm thấy gói học. Vui lòng kiểm tra lại ID.')
      );
    } finally {
      setIsSearching(false);
    }
  };

  const handleUseSession = async (subscriptionId: number) => {
    setIsUpdatingSession(true);

    try {
      const updated = await subscriptionApi.useSession(subscriptionId);
      setActiveSubscription(updated);
      setLastLookupId(updated.id);
      toast.success(
        'Đã dùng 1 buổi',
        `Gói #${updated.id} còn ${updated.totalSessions - updated.usedSessions} buổi.`
      );
    } catch (error) {
      toast.error(
        'Không thể cập nhật buổi học',
        translateError(error, 'Không thể dùng buổi học vào lúc này.')
      );
    } finally {
      setIsUpdatingSession(false);
    }
  };

  const hasResult = Boolean(activeSubscription);

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundImage:
          'radial-gradient(circle at top left, rgba(99,102,241,0.18), transparent 28%), radial-gradient(circle at top right, rgba(16,185,129,0.14), transparent 24%), linear-gradient(to bottom, #f8fafc, #eef2ff 56%, #f8fafc)',
      }}
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <section className="card overflow-hidden border-indigo-100 bg-white/90 shadow-lg backdrop-blur">
          <div className="grid gap-6 border-b border-slate-100 bg-gradient-to-r from-indigo-50 via-white to-emerald-50 px-6 py-6 lg:grid-cols-[1.3fr_0.7fr] lg:items-end sm:px-8">
            <div className="space-y-3">
              <span className="badge-indigo">Gói học / Subscriptions</span>
              <h1
                className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
              >
                Quản lý gói học và buổi sử dụng
              </h1>
              <p className="max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
                Tạo gói học, tra cứu theo ID và bấm dùng buổi ngay trên cùng một màn hình.
                Mọi trạng thái đều hiển thị rõ ràng bằng tiếng Việt.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50 px-4 py-3">
                <div className="text-xs font-medium uppercase tracking-[0.2em] text-indigo-500">
                  Luồng 1
                </div>
                <div className="mt-2 text-sm font-semibold text-slate-950">Tạo gói học</div>
              </div>
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3">
                <div className="text-xs font-medium uppercase tracking-[0.2em] text-emerald-500">
                  Luồng 2
                </div>
                <div className="mt-2 text-sm font-semibold text-slate-950">Tra cứu ID</div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div className="text-xs font-medium uppercase tracking-[0.2em] text-slate-500">
                  Luồng 3
                </div>
                <div className="mt-2 text-sm font-semibold text-slate-950">Dùng buổi</div>
              </div>
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <section className="card border-indigo-100 bg-white/95 p-6 shadow-sm">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 className="section-title">Tạo gói học mới</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Nhập thông tin học viên, gói học và mốc thời gian sử dụng.
                </p>
              </div>
              <span className="badge-indigo">Biểu mẫu</span>
            </div>

            <form className="space-y-5" onSubmit={handleCreate} noValidate>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="subscription-student-id">
                    ID học viên
                  </label>
                  <input
                    id="subscription-student-id"
                    className="input-field"
                    type="text"
                    inputMode="numeric"
                    value={formValues.studentId}
                    onChange={(event) => updateField('studentId', event.target.value)}
                    placeholder="12"
                    aria-invalid={Boolean(formErrors.studentId)}
                    aria-describedby={formErrors.studentId ? 'subscription-student-id-error' : undefined}
                  />
                  {formErrors.studentId ? (
                    <p id="subscription-student-id-error" className="mt-1 text-sm text-rose-600">
                      {formErrors.studentId}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label className="label" htmlFor="subscription-total-sessions">
                    Tổng số buổi
                  </label>
                  <input
                    id="subscription-total-sessions"
                    className="input-field"
                    type="text"
                    inputMode="numeric"
                    value={formValues.totalSessions}
                    onChange={(event) => updateField('totalSessions', event.target.value)}
                    placeholder="10"
                    aria-invalid={Boolean(formErrors.totalSessions)}
                    aria-describedby={
                      formErrors.totalSessions ? 'subscription-total-sessions-error' : undefined
                    }
                  />
                  {formErrors.totalSessions ? (
                    <p id="subscription-total-sessions-error" className="mt-1 text-sm text-rose-600">
                      {formErrors.totalSessions}
                    </p>
                  ) : null}
                </div>
              </div>

              <div>
                <label className="label" htmlFor="subscription-package-name">
                  Tên gói học
                </label>
                <input
                  id="subscription-package-name"
                  className="input-field"
                  type="text"
                  value={formValues.packageName}
                  onChange={(event) => updateField('packageName', event.target.value)}
                  placeholder="Basic 10"
                  aria-invalid={Boolean(formErrors.packageName)}
                  aria-describedby={
                    formErrors.packageName ? 'subscription-package-name-error' : undefined
                  }
                />
                {formErrors.packageName ? (
                  <p id="subscription-package-name-error" className="mt-1 text-sm text-rose-600">
                    {formErrors.packageName}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="subscription-start-date">
                    Ngày bắt đầu
                  </label>
                  <input
                    id="subscription-start-date"
                    className="input-field"
                    type="date"
                    value={formValues.startDate}
                    onChange={(event) => updateField('startDate', event.target.value)}
                    aria-invalid={Boolean(formErrors.startDate)}
                    aria-describedby={
                      formErrors.startDate ? 'subscription-start-date-error' : undefined
                    }
                  />
                  {formErrors.startDate ? (
                    <p id="subscription-start-date-error" className="mt-1 text-sm text-rose-600">
                      {formErrors.startDate}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label className="label" htmlFor="subscription-end-date">
                    Ngày kết thúc
                  </label>
                  <input
                    id="subscription-end-date"
                    className="input-field"
                    type="date"
                    value={formValues.endDate}
                    onChange={(event) => updateField('endDate', event.target.value)}
                    aria-invalid={Boolean(formErrors.endDate)}
                    aria-describedby={formErrors.endDate ? 'subscription-end-date-error' : undefined}
                  />
                  {formErrors.endDate ? (
                    <p id="subscription-end-date-error" className="mt-1 text-sm text-rose-600">
                      {formErrors.endDate}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-500">
                  Hãy kiểm tra lại ID học viên và khoảng thời gian trước khi lưu.
                </p>
                <button className="btn-primary" type="submit" disabled={isCreating}>
                  {isCreating ? 'Đang tạo...' : 'Tạo gói học'}
                </button>
              </div>
            </form>
          </section>

          <section className="space-y-6">
            <div className="card border-indigo-100 bg-white/95 p-6 shadow-sm">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <h2 className="section-title">Tra cứu theo ID gói học</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Nhập ID gói học để xem thông tin chi tiết và trạng thái buổi học.
                  </p>
                </div>
                <span className="badge-slate">Tìm kiếm</span>
              </div>

              <form className="space-y-4" onSubmit={handleSearch} noValidate>
                <div>
                  <label className="label" htmlFor="subscription-search-id">
                    ID gói học
                  </label>
                  <div className="flex gap-3">
                    <input
                      id="subscription-search-id"
                      className="input-field"
                      type="text"
                      inputMode="numeric"
                      value={searchId}
                      onChange={(event) => {
                        setSearchId(event.target.value);
                        setSearchError('');
                      }}
                      placeholder="Ví dụ: 5"
                      aria-invalid={Boolean(searchError)}
                      aria-describedby={searchError ? 'subscription-search-id-error' : undefined}
                    />
                    <button className="btn-secondary shrink-0" type="submit" disabled={isSearching}>
                      {isSearching ? 'Đang tìm...' : 'Tra cứu'}
                    </button>
                  </div>
                  {searchError ? (
                    <p id="subscription-search-id-error" className="mt-1 text-sm text-rose-600">
                      {searchError}
                    </p>
                  ) : null}
                </div>
              </form>
            </div>

            <div className="card border-indigo-100 bg-white/95 p-6 shadow-sm">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <h2 className="section-title">Kết quả tra cứu</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {lastLookupId ? `Đang xem gói #${lastLookupId}.` : 'Chưa có gói nào được chọn.'}
                  </p>
                </div>
                <span className="badge-indigo">
                  {hasResult ? 'Đã tải dữ liệu' : 'Chờ tra cứu'}
                </span>
              </div>

              {activeSubscription ? (
                <SubscriptionCard
                  subscription={activeSubscription}
                  onUseSession={handleUseSession}
                  isUpdating={isUpdatingSession}
                />
              ) : (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                  <p className="text-base font-semibold text-slate-900">
                    Nhập ID để xem chi tiết gói học
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    Màn hình này sẽ hiển thị số buổi đã dùng, số buổi còn lại, trạng thái hiệu lực
                    và nút dùng thêm 1 buổi khi có dữ liệu.
                  </p>
                  <div className="mt-4 inline-flex rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-500 shadow-sm">
                    Ví dụ: #5, #12, #24
                  </div>
                </div>
              )}
            </div>

            {activeSubscription ? (
              <div className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm">
                <p className="text-sm font-semibold text-slate-900">Tóm tắt nhanh</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-500">
                      Ngày bắt đầu
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {formatFriendlyDate(activeSubscription.startDate)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-500">
                      Ngày kết thúc
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {formatFriendlyDate(activeSubscription.endDate)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-500">
                      Mã học viên
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      #{activeSubscription.studentId}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
}
