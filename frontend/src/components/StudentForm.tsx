import { useState, type FormEvent } from 'react';
import type { CreateStudentDto } from '../types';

type StudentGender = CreateStudentDto['gender'] | '';
type StudentFormValues = Omit<CreateStudentDto, 'gender' | 'parentId'> & {
  gender: StudentGender;
  parentId: string;
};
type StudentFormErrors = Partial<Record<keyof StudentFormValues, string>>;

const initialValues: StudentFormValues = {
  name: '',
  dob: '',
  gender: '',
  currentGrade: '',
  parentId: '',
};

interface StudentFormProps {
  onSubmit: (data: CreateStudentDto) => Promise<void> | void;
  isSubmitting?: boolean;
}

function validate(values: StudentFormValues): StudentFormErrors {
  const errors: StudentFormErrors = {};
  const today = new Date();
  const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);

  if (!values.name.trim()) {
    errors.name = 'Vui lòng nhập họ và tên học sinh.';
  }

  if (!values.dob) {
    errors.dob = 'Vui lòng chọn ngày sinh.';
  } else if (values.dob > localToday) {
    errors.dob = 'Ngày sinh không được lớn hơn hôm nay.';
  }

  if (!values.gender) {
    errors.gender = 'Vui lòng chọn giới tính.';
  }

  if (!values.currentGrade.trim()) {
    errors.currentGrade = 'Vui lòng nhập lớp hiện tại.';
  }

  if (!values.parentId.trim()) {
    errors.parentId = 'Vui lòng nhập ID phụ huynh.';
  } else if (!/^\d+$/.test(values.parentId.trim()) || Number(values.parentId) <= 0) {
    errors.parentId = 'ID phụ huynh phải là số nguyên dương.';
  }

  return errors;
}

export default function StudentForm({ onSubmit, isSubmitting = false }: StudentFormProps) {
  const [values, setValues] = useState<StudentFormValues>(initialValues);
  const [errors, setErrors] = useState<StudentFormErrors>({});

  const updateField = <K extends keyof StudentFormValues>(field: K, value: StudentFormValues[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors = validate(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    await onSubmit({
      name: values.name.trim(),
      dob: values.dob,
      gender: values.gender as CreateStudentDto['gender'],
      currentGrade: values.currentGrade.trim(),
      parentId: Number(values.parentId),
    });
  };

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      <div>
        <label className="label" htmlFor="student-name">
          Họ và tên học sinh
        </label>
        <input
          id="student-name"
          className="input-field"
          type="text"
          value={values.name}
          onChange={(event) => updateField('name', event.target.value)}
          placeholder="Trần Gia Hân"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? 'student-name-error' : undefined}
        />
        {errors.name ? (
          <p id="student-name-error" className="mt-1 text-sm text-rose-600">
            {errors.name}
          </p>
        ) : null}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="student-dob">
            Ngày sinh
          </label>
          <input
            id="student-dob"
            className="input-field"
            type="date"
            value={values.dob}
            onChange={(event) => updateField('dob', event.target.value)}
            aria-invalid={Boolean(errors.dob)}
            aria-describedby={errors.dob ? 'student-dob-error' : undefined}
          />
          {errors.dob ? (
            <p id="student-dob-error" className="mt-1 text-sm text-rose-600">
              {errors.dob}
            </p>
          ) : null}
        </div>

        <div>
          <label className="label" htmlFor="student-gender">
            Giới tính
          </label>
          <select
            id="student-gender"
            className="input-field"
            value={values.gender}
            onChange={(event) => updateField('gender', event.target.value as StudentGender)}
            aria-invalid={Boolean(errors.gender)}
            aria-describedby={errors.gender ? 'student-gender-error' : undefined}
          >
            <option value="">Chọn giới tính</option>
            <option value="MALE">Nam</option>
            <option value="FEMALE">Nữ</option>
            <option value="OTHER">Khác</option>
          </select>
          {errors.gender ? (
            <p id="student-gender-error" className="mt-1 text-sm text-rose-600">
              {errors.gender}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="student-grade">
            Lớp hiện tại
          </label>
          <input
            id="student-grade"
            className="input-field"
            type="text"
            value={values.currentGrade}
            onChange={(event) => updateField('currentGrade', event.target.value)}
            placeholder="Lớp 5A"
            aria-invalid={Boolean(errors.currentGrade)}
            aria-describedby={errors.currentGrade ? 'student-grade-error' : undefined}
          />
          {errors.currentGrade ? (
            <p id="student-grade-error" className="mt-1 text-sm text-rose-600">
              {errors.currentGrade}
            </p>
          ) : null}
        </div>

        <div>
          <label className="label" htmlFor="student-parent-id">
            ID phụ huynh
          </label>
          <input
            id="student-parent-id"
            className="input-field"
            type="number"
            min="1"
            step="1"
            value={values.parentId}
            onChange={(event) => updateField('parentId', event.target.value)}
            placeholder="12"
            aria-invalid={Boolean(errors.parentId)}
            aria-describedby={errors.parentId ? 'student-parent-id-error' : undefined}
          />
          {errors.parentId ? (
            <p id="student-parent-id-error" className="mt-1 text-sm text-rose-600">
              {errors.parentId}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500">Hãy kiểm tra kỹ ID phụ huynh trước khi lưu.</p>
        <button className="btn-primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Đang tạo...' : 'Tạo học sinh'}
        </button>
      </div>
    </form>
  );
}
