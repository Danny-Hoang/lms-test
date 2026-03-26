import type { ClassSummary } from '../types';
import { getAvailableSlots, getCurrentStudents, isClassFull } from '../lib/school';

interface ClassCardProps {
  classItem: ClassSummary;
  onRegister: (classItem: ClassSummary) => void;
}

function ClassCard({ classItem, onRegister }: ClassCardProps) {
  const currentStudents = getCurrentStudents(classItem);
  const remainingSlots = getAvailableSlots(classItem);
  const isFull = isClassFull(classItem);

  return (
    <article
      className={`card overflow-hidden border transition-all duration-200 ${
        isFull
          ? 'border-rose-200 bg-rose-50/70'
          : 'border-indigo-100 bg-white hover:-translate-y-0.5 hover:shadow-md'
      }`}
    >
      <div
        className={`h-1.5 ${
          isFull
            ? 'bg-gradient-to-r from-rose-400 to-orange-400'
            : 'bg-gradient-to-r from-indigo-500 to-sky-500'
        }`}
      />
      <div className="p-4 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-slate-900 truncate">
              {classItem.name}
            </h3>
            <p className="mt-1 text-sm text-slate-600">{classItem.subject}</p>
          </div>
          <span className={isFull ? 'badge-red' : 'badge-green'}>
            {isFull ? 'Đã đầy' : `${remainingSlots} chỗ trống`}
          </span>
        </div>

        <div className="space-y-2 text-sm text-slate-700">
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">Khung giờ</span>
            <span className="font-medium text-slate-900">{classItem.timeSlot}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">Giáo viên</span>
            <span className="font-medium text-slate-900 truncate">
              {classItem.teacherName}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">Sĩ số</span>
            <span className="font-medium text-slate-900">
              {currentStudents}/{classItem.maxStudents}
            </span>
          </div>
        </div>

        <button
          type="button"
          className={
            isFull
              ? 'w-full rounded-lg bg-slate-200 px-4 py-2 font-medium text-slate-500 transition-colors duration-200 cursor-not-allowed'
              : 'btn-primary w-full'
          }
          disabled={isFull}
          onClick={() => onRegister(classItem)}
        >
          {isFull ? 'Lớp đã đủ học viên' : 'Đăng ký học viên'}
        </button>
      </div>
    </article>
  );
}

export default ClassCard;
