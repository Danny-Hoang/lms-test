import { useEffect, type FormEvent } from 'react';

interface RegisterDialogProps {
  open: boolean;
  className: string;
  studentId: string;
  loading?: boolean;
  error?: string | null;
  onStudentIdChange: (value: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

function RegisterDialog({
  open,
  className,
  studentId,
  loading = false,
  error = null,
  onStudentIdChange,
  onSubmit,
  onClose,
}: RegisterDialogProps) {
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-6 backdrop-blur-sm"
      onMouseDown={onClose}
    >
      <div
        className="card relative w-full max-w-lg overflow-hidden border border-slate-200 shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="border-b border-slate-200 bg-gradient-to-r from-indigo-50 to-sky-50 px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-indigo-600">
            Đăng ký lớp học
          </p>
          <h2 className="mt-1 text-xl font-semibold text-slate-900">{className}</h2>
          <p className="mt-1 text-sm text-slate-600">
            Nhập mã học viên để ghi danh vào lớp này.
          </p>
        </div>

        <form className="space-y-4 px-5 py-5" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="student-id" className="label">
              Mã học viên
            </label>
            <input
              id="student-id"
              className="input-field"
              inputMode="numeric"
              placeholder="Ví dụ: 1024"
              value={studentId}
              onChange={(event) => onStudentIdChange(event.target.value)}
              autoFocus
            />
          </div>

          {error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={loading}
            >
              Hủy
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Đang đăng ký...' : 'Xác nhận đăng ký'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default RegisterDialog;
