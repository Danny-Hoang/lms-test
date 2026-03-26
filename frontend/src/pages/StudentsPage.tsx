import { useEffect, useRef, useState, type FormEvent } from 'react';
import StudentForm from '../components/StudentForm';
import { studentApi } from '../api/client';
import type { Parent, Student, CreateStudentDto } from '../types';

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

function unwrapStudent(payload: unknown): Student {
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    if (record.student && typeof record.student === 'object') {
      return record.student as Student;
    }

    if (record.data && typeof record.data === 'object') {
      return record.data as Student;
    }
  }

  return payload as Student;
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

function genderLabel(gender?: Student['gender']) {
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

export default function StudentsPage() {
  const [createdStudent, setCreatedStudent] = useState<Student | null>(null);
  const [searchStudent, setSearchStudent] = useState<Student | null>(null);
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

  const hydrateStudent = async (id: number) => {
    const hydrated = unwrapStudent(await studentApi.getById(id));
    const parent = hydrated.parent ? unwrapParent(hydrated.parent) : null;
    return parent ? { ...hydrated, parent } : hydrated;
  };

  const handleCreateStudent = async (data: CreateStudentDto) => {
    setIsCreating(true);

    try {
      const created = unwrapStudent(await studentApi.create(data));
      const hydrated = created.id ? await hydrateStudent(created.id) : created;
      setCreatedStudent(hydrated);
      showToast('success', `Đã tạo học sinh #${hydrated.id}.`);
      setFormKey((current) => current + 1);
    } catch (error) {
      showToast('error', getErrorMessage(error, 'Không thể tạo học sinh. Vui lòng thử lại.'));
    } finally {
      setIsCreating(false);
    }
  };

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalized = searchId.trim();
    if (!normalized) {
      setSearchError('Vui lòng nhập ID học sinh.');
      return;
    }

    if (!/^\d+$/.test(normalized) || Number(normalized) <= 0) {
      setSearchError('ID học sinh phải là số nguyên dương.');
      return;
    }

    setSearchError('');
    setIsSearching(true);

    try {
      const student = await hydrateStudent(Number(normalized));
      setSearchStudent(student);
      showToast('success', `Đã tải học sinh #${student.id}.`);
    } catch (error) {
      setSearchStudent(null);
      showToast('error', getErrorMessage(error, 'Không tìm thấy học sinh.'));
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
              Quản lý học sinh
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
              Tạo học sinh, gắn với phụ huynh theo ID và tra cứu nhanh toàn bộ thông tin cùng
              người giám hộ trong một màn hình.
            </p>
          </div>

          <div className="grid gap-4 px-6 py-5 sm:grid-cols-3 sm:px-8">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Luồng 1</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">Tạo học sinh</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Luồng 2</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">Gắn phụ huynh</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Luồng 3</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">Tìm theo ID</p>
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="space-y-6">
            <section className="card p-6 shadow-sm">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <h2 className="section-title">Tra cứu học sinh theo ID</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Nhập ID để xem học sinh và phụ huynh liên kết.
                  </p>
                </div>
                <span className="badge-indigo">Tra cứu</span>
              </div>

              <form className="space-y-3" onSubmit={handleSearch}>
                <div>
                  <label className="label" htmlFor="student-search-id">
                    ID học sinh
                  </label>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <input
                      id="student-search-id"
                      className="input-field sm:flex-1"
                      type="number"
                      min="1"
                      step="1"
                      value={searchId}
                      onChange={(event) => setSearchId(event.target.value)}
                      placeholder="Ví dụ: 7"
                      aria-invalid={Boolean(searchError)}
                      aria-describedby={searchError ? 'student-search-error' : undefined}
                    />
                    <button className="btn-secondary" type="submit" disabled={isSearching}>
                      {isSearching ? 'Đang tìm...' : 'Tìm học sinh'}
                    </button>
                  </div>
                  {searchError ? (
                    <p id="student-search-error" className="mt-1 text-sm text-rose-600">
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
                    Học sinh và phụ huynh sẽ hiển thị cùng nhau để kiểm tra nhanh.
                  </p>
                </div>
                <span className="badge-slate">
                  {searchStudent ? `ID #${searchStudent.id}` : 'Chưa có dữ liệu'}
                </span>
              </div>

              {searchStudent ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-indigo-700">Học sinh</p>
                        <h3 className="mt-1 text-lg font-semibold text-slate-900">
                          {searchStudent.name}
                        </h3>
                      </div>
                      <span className="badge-indigo">#{searchStudent.id}</span>
                    </div>

                    <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                      <div>
                        <dt className="text-xs uppercase tracking-wide text-slate-500">Ngày sinh</dt>
                        <dd className="mt-1 text-sm font-medium text-slate-900">
                          {formatDate(searchStudent.dob)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase tracking-wide text-slate-500">Giới tính</dt>
                        <dd className="mt-1 text-sm font-medium text-slate-900">
                          {genderLabel(searchStudent.gender)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase tracking-wide text-slate-500">Lớp hiện tại</dt>
                        <dd className="mt-1 text-sm font-medium text-slate-900">
                          {searchStudent.currentGrade}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase tracking-wide text-slate-500">Phụ huynh ID</dt>
                        <dd className="mt-1 text-sm font-medium text-slate-900">
                          #{searchStudent.parentId}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {searchStudent.parent ? (
                    <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-medium text-indigo-700">Phụ huynh</p>
                          <h4 className="mt-1 text-base font-semibold text-slate-900">
                            {searchStudent.parent.name}
                          </h4>
                        </div>
                        <span className="badge-indigo">#{searchStudent.parent.id}</span>
                      </div>

                      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                        <div>
                          <dt className="text-xs uppercase tracking-wide text-slate-500">Điện thoại</dt>
                          <dd className="mt-1 text-sm font-medium text-slate-900">
                            {searchStudent.parent.phone}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs uppercase tracking-wide text-slate-500">Email</dt>
                          <dd className="mt-1 text-sm font-medium text-slate-900">
                            {searchStudent.parent.email}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-sm text-slate-500">
                  Nhập ID và bấm tìm để xem chi tiết học sinh.
                </div>
              )}
            </section>
          </div>

          <section className="card p-6 shadow-sm">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 className="section-title">Tạo học sinh mới</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Điền ngày sinh, lớp hiện tại và ID phụ huynh để tạo hồ sơ học sinh.
                </p>
              </div>
              <span className="badge-indigo">Biểu mẫu</span>
            </div>

            <StudentForm key={formKey} onSubmit={handleCreateStudent} isSubmitting={isCreating} />

            {createdStudent ? (
              <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-[0.16em] text-emerald-700">
                      Vừa tạo
                    </p>
                    <h3 className="mt-1 text-xl font-semibold text-slate-900">
                      {createdStudent.name}
                    </h3>
                  </div>
                  <span className="badge-green">ID #{createdStudent.id}</span>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-white/80 p-3">
                    <p className="text-xs uppercase tracking-wide text-slate-500">Lớp hiện tại</p>
                    <p className="mt-1 text-sm font-medium text-slate-900">
                      {createdStudent.currentGrade}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/80 p-3">
                    <p className="text-xs uppercase tracking-wide text-slate-500">Phụ huynh ID</p>
                    <p className="mt-1 text-sm font-medium text-slate-900">
                      #{createdStudent.parentId}
                    </p>
                  </div>
                </div>

                {createdStudent.parent ? (
                  <div className="mt-4 rounded-xl bg-white/80 p-3">
                    <p className="text-xs uppercase tracking-wide text-slate-500">Phụ huynh liên kết</p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {createdStudent.parent.name}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      {createdStudent.parent.phone} · {createdStudent.parent.email}
                    </p>
                  </div>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
}
