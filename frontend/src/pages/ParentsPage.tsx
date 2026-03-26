import { useEffect, useRef, useState, type FormEvent } from 'react';
import ParentForm from '../components/ParentForm';
import { parentApi } from '../api/client';
import type { Parent, Student, CreateParentDto } from '../types';

type ToastTone = 'success' | 'error';

interface ToastState {
  id: number;
  tone: ToastTone;
  message: string;
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object') {
    const response = (error as { response?: { data?: unknown } }).response;
    const data = response?.data;

    if (typeof data === 'string' && data.trim()) {
      return data;
    }

    if (data && typeof data === 'object') {
      const message = (data as { message?: unknown }).message;
      if (typeof message === 'string' && message.trim()) {
        return message;
      }

      const errorMessage = (data as { error?: unknown }).error;
      if (typeof errorMessage === 'string' && errorMessage.trim()) {
        return errorMessage;
      }
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

function unwrapParent(payload: unknown): Parent {
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    if (record.parent && typeof record.parent === 'object') {
      return record.parent as Parent;
    }

    if (record.data && typeof record.data === 'object') {
      return record.data as Parent;
    }
  }

  return payload as Parent;
}

function formatGenderLabel(gender?: Student['gender']) {
  switch (gender) {
    case 'MALE':
      return 'Nam';
    case 'FEMALE':
      return 'Nữ';
    case 'OTHER':
      return 'Khác';
    default:
      return 'Không rõ';
  }
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('vi-VN');
}

function toastClasses(tone: ToastTone) {
  return tone === 'success'
    ? 'border-emerald-200 bg-emerald-50 text-emerald-900 shadow-emerald-100'
    : 'border-rose-200 bg-rose-50 text-rose-900 shadow-rose-100';
}

export default function ParentsPage() {
  const [createdParent, setCreatedParent] = useState<Parent | null>(null);
  const [searchedParent, setSearchedParent] = useState<Parent | null>(null);
  const [searchId, setSearchId] = useState('');
  const [searchError, setSearchError] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [formKey, setFormKey] = useState(0);
  const toastIdRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (tone: ToastTone, message: string) => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, tone, message });

    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }

    toastTimerRef.current = window.setTimeout(() => {
      setToast((current) => (current?.id === toastIdRef.current ? null : current));
    }, 3600);
  };

  const handleCreateParent = async (data: CreateParentDto) => {
    setIsCreating(true);

    try {
      const created = unwrapParent(await parentApi.create(data));
      const hydrated = created.id ? unwrapParent(await parentApi.getById(created.id)) : created;
      setCreatedParent(hydrated);
      showToast('success', `Đã tạo phụ huynh #${hydrated.id}.`);
      setFormKey((current) => current + 1);
    } catch (error) {
      showToast('error', getErrorMessage(error, 'Không thể tạo phụ huynh. Vui lòng thử lại.'));
    } finally {
      setIsCreating(false);
    }
  };

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalized = searchId.trim();
    if (!normalized) {
      setSearchError('Vui lòng nhập ID phụ huynh.');
      return;
    }

    if (!/^\d+$/.test(normalized) || Number(normalized) <= 0) {
      setSearchError('ID phụ huynh phải là số nguyên dương.');
      return;
    }

    setSearchError('');
    setIsSearching(true);

    try {
      const parent = unwrapParent(await parentApi.getById(Number(normalized)));
      setSearchedParent(parent);
      showToast('success', `Đã tải phụ huynh #${parent.id}.`);
    } catch (error) {
      setSearchedParent(null);
      showToast('error', getErrorMessage(error, 'Không tìm thấy phụ huynh.'));
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
        {toast ? (
          <div className="fixed right-4 top-4 z-50 w-[min(92vw,24rem)]">
            <div className={`toast-enter rounded-2xl border px-4 py-3 shadow-lg ${toastClasses(toast.tone)}`}>
              <p className="text-sm font-semibold">
                {toast.tone === 'success' ? 'Thành công' : 'Có lỗi xảy ra'}
              </p>
              <p className="mt-1 text-sm">{toast.message}</p>
            </div>
          </div>
        ) : null}

        <section className="card overflow-hidden border-indigo-100 bg-white/95 shadow-sm">
          <div className="border-b border-slate-100 bg-gradient-to-r from-indigo-50 via-white to-slate-50 px-6 py-6 sm:px-8">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-600">
              Parents / Students
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
              Quản lý phụ huynh
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
              Tạo mới phụ huynh, tra cứu theo ID và xem nhanh danh sách học sinh liên kết trong
              một trải nghiệm gọn gàng, rõ ràng.
            </p>
          </div>

          <div className="grid gap-4 px-6 py-5 sm:grid-cols-3 sm:px-8">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Luồng 1</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">Tạo phụ huynh</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Luồng 2</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">Tìm theo ID</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Luồng 3</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">Xem học sinh</p>
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <section className="card p-6 shadow-sm">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 className="section-title">Tạo phụ huynh mới</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Nhập thông tin liên hệ cơ bản để thêm nhanh phụ huynh vào hệ thống.
                </p>
              </div>
              <span className="badge-indigo">Biểu mẫu</span>
            </div>
            <ParentForm key={formKey} onSubmit={handleCreateParent} isSubmitting={isCreating} />

            {createdParent ? (
              <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-[0.16em] text-emerald-700">
                      Vừa tạo
                    </p>
                    <h3 className="mt-1 text-xl font-semibold text-slate-900">
                      {createdParent.name}
                    </h3>
                  </div>
                  <span className="badge-green">ID #{createdParent.id}</span>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-white/80 p-3">
                    <p className="text-xs uppercase tracking-wide text-slate-500">Điện thoại</p>
                    <p className="mt-1 text-sm font-medium text-slate-900">{createdParent.phone}</p>
                  </div>
                  <div className="rounded-xl bg-white/80 p-3">
                    <p className="text-xs uppercase tracking-wide text-slate-500">Email</p>
                    <p className="mt-1 break-words text-sm font-medium text-slate-900">
                      {createdParent.email}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/80 p-3">
                    <p className="text-xs uppercase tracking-wide text-slate-500">Học sinh</p>
                    <p className="mt-1 text-sm font-medium text-slate-900">
                      {createdParent.students?.length ?? 0} em
                    </p>
                  </div>
                </div>
              </div>
            ) : null}
          </section>

          <div className="space-y-6">
            <section className="card p-6 shadow-sm">
              <div className="mb-5">
                <h2 className="section-title">Tra cứu phụ huynh theo ID</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Nhập ID để xem thông tin phụ huynh và danh sách học sinh đang gắn với họ.
                </p>
              </div>

              <form className="space-y-3" onSubmit={handleSearch}>
                <div>
                  <label className="label" htmlFor="parent-search-id">
                    ID phụ huynh
                  </label>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <input
                      id="parent-search-id"
                      className="input-field sm:flex-1"
                      type="number"
                      min="1"
                      step="1"
                      value={searchId}
                      onChange={(event) => setSearchId(event.target.value)}
                      placeholder="Ví dụ: 3"
                      aria-invalid={Boolean(searchError)}
                      aria-describedby={searchError ? 'parent-search-error' : undefined}
                    />
                    <button className="btn-secondary" type="submit" disabled={isSearching}>
                      {isSearching ? 'Đang tìm...' : 'Tìm phụ huynh'}
                    </button>
                  </div>
                  {searchError ? (
                    <p id="parent-search-error" className="mt-1 text-sm text-rose-600">
                      {searchError}
                    </p>
                  ) : null}
                </div>
              </form>
            </section>

            <section className="card p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="section-title">Kết quả tra cứu</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Thông tin phụ huynh và các học sinh liên kết sẽ hiển thị ở đây.
                  </p>
                </div>
                <span className="badge-slate">
                  {searchedParent ? `ID #${searchedParent.id}` : 'Chưa có dữ liệu'}
                </span>
              </div>

              {searchedParent ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-indigo-700">Phụ huynh</p>
                        <h3 className="mt-1 text-lg font-semibold text-slate-900">
                          {searchedParent.name}
                        </h3>
                      </div>
                      <span className="badge-indigo">#{searchedParent.id}</span>
                    </div>

                    <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                      <div>
                        <dt className="text-xs uppercase tracking-wide text-slate-500">Điện thoại</dt>
                        <dd className="mt-1 text-sm font-medium text-slate-900">{searchedParent.phone}</dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase tracking-wide text-slate-500">Email</dt>
                        <dd className="mt-1 text-sm font-medium text-slate-900">{searchedParent.email}</dd>
                      </div>
                    </dl>
                  </div>

                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <h4 className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-500">
                        Danh sách học sinh
                      </h4>
                      <span className="badge-slate">{searchedParent.students?.length ?? 0} học sinh</span>
                    </div>

                    {searchedParent.students?.length ? (
                      <div className="grid gap-3">
                        {searchedParent.students.map((student) => (
                          <article key={student.id} className="rounded-2xl border border-slate-200 p-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <p className="text-sm font-medium text-slate-500">Học sinh</p>
                                <h5 className="mt-1 text-base font-semibold text-slate-900">
                                  {student.name}
                                </h5>
                              </div>
                              <span className="badge-indigo">#{student.id}</span>
                            </div>

                            <div className="mt-3 flex flex-wrap gap-2">
                              <span className="badge-slate">{student.currentGrade}</span>
                              <span className="badge-slate">{formatGenderLabel(student.gender)}</span>
                              <span className="badge-slate">{formatDate(student.dob)}</span>
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-500">
                        Phụ huynh này chưa có học sinh liên kết.
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-sm text-slate-500">
                  Nhập ID và bấm tìm để xem chi tiết phụ huynh.
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
