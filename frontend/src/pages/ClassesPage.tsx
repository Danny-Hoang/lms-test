import { useEffect, useState, type FormEvent } from 'react';
import ClassCard from '../components/ClassCard';
import RegisterDialog from '../components/RegisterDialog';
import { classApi, getApiErrorMessage, registrationApi } from '../api/client';
import {
  DAY_LABELS,
  DAYS_OF_WEEK,
  getCurrentStudents,
  groupClassesByDay,
} from '../lib/school';
import type { ClassSummary, CreateClassDto, DayOfWeek } from '../types';

function getFriendlyMessage(error: unknown): string {
  const rawMessage = getApiErrorMessage(error, 'Da xay ra loi khi xu ly yeu cau.');

  const message = rawMessage.toLowerCase();

  if (message.includes('class is full')) return 'Lớp này đã đủ sĩ số.';
  if (message.includes('time slot conflict')) {
    return 'Học viên đã có lớp trùng lịch trong khung giờ này.';
  }
  if (message.includes('required')) return 'Vui lòng điền đầy đủ thông tin.';
  if (message.includes('time_slot must be in format')) {
    return 'Khung giờ phải theo định dạng HH:MM-HH:MM.';
  }
  if (message.includes('no active subscription')) {
    return 'Học viên chưa có gói học hợp lệ hoặc đã dùng hết buổi.';
  }
  if (message.includes('student already registered')) {
    return 'Học viên đã được đăng ký vào lớp này rồi.';
  }
  if (message.includes('student not found')) {
    return 'Không tìm thấy học viên với mã vừa nhập.';
  }
  if (message.includes('class not found')) {
    return 'Không tìm thấy lớp học.';
  }
  if (message.includes('invalid id')) return 'Mã học viên không hợp lệ.';

  return rawMessage || 'Đã xảy ra lỗi khi xử lý yêu cầu.';
}

function sortByTimeSlot(a: ClassSummary, b: ClassSummary) {
  return a.timeSlot.localeCompare(b.timeSlot);
}

function ClassesPage() {
  const [classes, setClasses] = useState<ClassSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    subject: '',
    dayOfWeek: 'MONDAY' as DayOfWeek,
    timeSlot: '',
    teacherName: '',
    maxStudents: '20',
  });
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [selectedClass, setSelectedClass] = useState<ClassSummary | null>(null);
  const [studentId, setStudentId] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);

  const loadClasses = async () => {
    setIsLoading(true);
    setPageError(null);

    try {
      const response = await classApi.list();
      setClasses(response.slice().sort(sortByTimeSlot));
    } catch (error) {
      setPageError(getFriendlyMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadClasses();
  }, []);

  const classesByDay = groupClassesByDay(classes);

  const totalClasses = classes.length;
  const totalStudents = classes.reduce(
    (sum, classItem) => sum + getCurrentStudents(classItem),
    0
  );
  const fullClasses = classes.filter((classItem) => getCurrentStudents(classItem) >= classItem.maxStudents).length;

  const handleCreateClass = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCreateError(null);
    setIsCreating(true);

    try {
      const payload: CreateClassDto = {
        name: form.name.trim(),
        subject: form.subject.trim(),
        dayOfWeek: form.dayOfWeek,
        timeSlot: form.timeSlot.trim(),
        teacherName: form.teacherName.trim(),
        maxStudents: Number(form.maxStudents),
      };

      await classApi.create(payload);
      setForm({
        name: '',
        subject: '',
        dayOfWeek: 'MONDAY',
        timeSlot: '',
        teacherName: '',
        maxStudents: '20',
      });
      await loadClasses();
    } catch (error) {
      setCreateError(getFriendlyMessage(error));
    } finally {
      setIsCreating(false);
    }
  };

  const openRegisterDialog = (classItem: ClassSummary) => {
    const currentStudents = getCurrentStudents(classItem);

    if (currentStudents >= classItem.maxStudents) {
      setRegisterError('Lớp này đã đủ sĩ số.');
      return;
    }

    setSelectedClass(classItem);
    setStudentId('');
    setRegisterError(null);
  };

  const closeRegisterDialog = () => {
    setSelectedClass(null);
    setStudentId('');
    setRegisterError(null);
    setIsRegistering(false);
  };

  const handleRegister = async () => {
    if (!selectedClass) return;

    const parsedStudentId = Number(studentId);
    if (!studentId.trim() || Number.isNaN(parsedStudentId) || parsedStudentId <= 0) {
      setRegisterError('Vui lòng nhập mã học viên hợp lệ.');
      return;
    }

    setIsRegistering(true);
    setRegisterError(null);

    try {
      await registrationApi.register(selectedClass.id, parsedStudentId);
      await loadClasses();
      closeRegisterDialog();
    } catch (error) {
      setRegisterError(getFriendlyMessage(error));
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundImage:
          'radial-gradient(circle at top left, rgba(99,102,241,0.18), transparent 30%), radial-gradient(circle at top right, rgba(14,165,233,0.14), transparent 26%), linear-gradient(to bottom, #f8fafc, #eef2ff 55%, #f8fafc)',
      }}
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <header className="card overflow-hidden border border-indigo-100 bg-white/90 shadow-lg backdrop-blur">
          <div className="grid gap-6 p-6 lg:grid-cols-[1.3fr_0.7fr] lg:items-end">
            <div className="space-y-3">
              <span className="badge-indigo">Quản lý lớp học</span>
              <h1
                className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
              >
                Lịch lớp tuần này
              </h1>
              <p className="max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
                Tạo lớp mới, xem toàn bộ lịch 7 ngày và đăng ký học viên ngay trên
                một màn hình duy nhất.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50 px-4 py-3">
                <div className="text-xs font-medium uppercase tracking-[0.2em] text-indigo-500">
                  Tổng lớp
                </div>
                <div className="mt-2 text-2xl font-semibold text-slate-950">
                  {totalClasses}
                </div>
              </div>
              <div className="rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3">
                <div className="text-xs font-medium uppercase tracking-[0.2em] text-sky-500">
                  Học viên
                </div>
                <div className="mt-2 text-2xl font-semibold text-slate-950">
                  {totalStudents}
                </div>
              </div>
              <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3">
                <div className="text-xs font-medium uppercase tracking-[0.2em] text-rose-500">
                  Lớp đầy
                </div>
                <div className="mt-2 text-2xl font-semibold text-slate-950">
                  {fullClasses}
                </div>
              </div>
            </div>
          </div>
        </header>

        <section className="card border border-slate-200 bg-white/90 p-5 shadow-sm backdrop-blur">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="section-title">Tạo lớp mới</h2>
              <p className="mt-1 text-sm text-slate-600">
                Điền đủ thông tin để thêm lớp vào thời khóa biểu tuần.
              </p>
            </div>
            <span className="badge-slate">Biểu mẫu tạo lớp</span>
          </div>

          {createError ? (
            <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {createError}
            </div>
          ) : null}

          <form className="grid gap-4 md:grid-cols-2 xl:grid-cols-6" onSubmit={handleCreateClass}>
            <div className="xl:col-span-2">
              <label className="label" htmlFor="class-name">
                Tên lớp
              </label>
              <input
                id="class-name"
                className="input-field"
                value={form.name}
                onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                placeholder="Ví dụ: Toán nâng cao"
              />
            </div>
            <div>
              <label className="label" htmlFor="subject">
                Môn học
              </label>
              <input
                id="subject"
                className="input-field"
                value={form.subject}
                onChange={(event) => setForm((prev) => ({ ...prev, subject: event.target.value }))}
                placeholder="Ví dụ: Math"
              />
            </div>
            <div>
              <label className="label" htmlFor="day-of-week">
                Thứ
              </label>
              <select
                id="day-of-week"
                className="input-field"
                value={form.dayOfWeek}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    dayOfWeek: event.target.value as DayOfWeek,
                  }))
                }
              >
                {DAYS_OF_WEEK.map((day) => (
                  <option key={day} value={day}>
                    {DAY_LABELS[day]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="time-slot">
                Khung giờ
              </label>
              <input
                id="time-slot"
                className="input-field"
                value={form.timeSlot}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, timeSlot: event.target.value }))
                }
                placeholder="08:00-09:30"
              />
            </div>
            <div>
              <label className="label" htmlFor="teacher-name">
                Giáo viên
              </label>
              <input
                id="teacher-name"
                className="input-field"
                value={form.teacherName}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, teacherName: event.target.value }))
                }
                placeholder="Ví dụ: Cô Lan"
              />
            </div>
            <div>
              <label className="label" htmlFor="max-students">
                Sĩ số tối đa
              </label>
              <input
                id="max-students"
                type="number"
                min="1"
                className="input-field"
                value={form.maxStudents}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, maxStudents: event.target.value }))
                }
              />
            </div>
            <div className="xl:col-span-6 flex justify-end">
              <button type="submit" className="btn-primary" disabled={isCreating}>
                {isCreating ? 'Đang tạo lớp...' : 'Tạo lớp'}
              </button>
            </div>
          </form>
        </section>

        {pageError ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {pageError}
          </div>
        ) : null}

        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="section-title">Lịch lớp 7 ngày</h2>
              <p className="mt-1 text-sm text-slate-600">
                Xem từng ngày trong tuần, tối ưu cho cả desktop và màn hình nhỏ.
              </p>
            </div>
            {isLoading ? <span className="badge-slate">Đang tải dữ liệu</span> : null}
          </div>

          <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-7">
            {DAYS_OF_WEEK.map((day) => {
              const dayClasses = classesByDay[day];

              return (
                <div key={day} className="card border border-slate-200 bg-white/90 p-4">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-900">
                        {DAY_LABELS[day]}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {dayClasses.length} lớp trong ngày
                      </p>
                    </div>
                    <span className="badge-slate">{dayClasses.length}</span>
                  </div>

                  <div className="space-y-3">
                    {dayClasses.length > 0 ? (
                      dayClasses
                        .slice()
                        .sort(sortByTimeSlot)
                        .map((classItem) => (
                        <ClassCard
                          key={classItem.id}
                          classItem={classItem}
                          onRegister={openRegisterDialog}
                        />
                        ))
                    ) : (
                      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
                        Chưa có lớp nào.
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <RegisterDialog
        open={Boolean(selectedClass)}
        className={selectedClass?.name ?? ''}
        studentId={studentId}
        loading={isRegistering}
        error={registerError}
        onStudentIdChange={setStudentId}
        onSubmit={handleRegister}
        onClose={closeRegisterDialog}
      />
    </div>
  );
}

export default ClassesPage;
