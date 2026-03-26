import { useState, type FormEvent } from 'react';
import type { CreateParentDto } from '../types';

type ParentFormValues = CreateParentDto;
type ParentFormErrors = Partial<Record<keyof ParentFormValues, string>>;

const initialValues: ParentFormValues = {
  name: '',
  phone: '',
  email: '',
};

interface ParentFormProps {
  onSubmit: (data: CreateParentDto) => Promise<void> | void;
  isSubmitting?: boolean;
}

function validate(values: ParentFormValues): ParentFormErrors {
  const errors: ParentFormErrors = {};

  if (!values.name.trim()) {
    errors.name = 'Vui lòng nhập họ và tên phụ huynh.';
  }

  if (!values.phone.trim()) {
    errors.phone = 'Vui lòng nhập số điện thoại.';
  } else if (!/^[0-9+\-\s()]{7,}$/.test(values.phone.trim())) {
    errors.phone = 'Số điện thoại chưa đúng định dạng.';
  }

  if (!values.email.trim()) {
    errors.email = 'Vui lòng nhập email.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Email chưa đúng định dạng.';
  }

  return errors;
}

export default function ParentForm({ onSubmit, isSubmitting = false }: ParentFormProps) {
  const [values, setValues] = useState<ParentFormValues>(initialValues);
  const [errors, setErrors] = useState<ParentFormErrors>({});

  const updateField = <K extends keyof ParentFormValues>(field: K, value: ParentFormValues[K]) => {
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
      phone: values.phone.trim(),
      email: values.email.trim(),
    });
  };

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      <div>
        <label className="label" htmlFor="parent-name">
          Họ và tên phụ huynh
        </label>
        <input
          id="parent-name"
          className="input-field"
          type="text"
          value={values.name}
          onChange={(event) => updateField('name', event.target.value)}
          placeholder="Nguyễn Minh Anh"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? 'parent-name-error' : undefined}
        />
        {errors.name ? (
          <p id="parent-name-error" className="mt-1 text-sm text-rose-600">
            {errors.name}
          </p>
        ) : null}
      </div>

      <div>
        <label className="label" htmlFor="parent-phone">
          Số điện thoại
        </label>
        <input
          id="parent-phone"
          className="input-field"
          type="tel"
          value={values.phone}
          onChange={(event) => updateField('phone', event.target.value)}
          placeholder="0912 345 678"
          aria-invalid={Boolean(errors.phone)}
          aria-describedby={errors.phone ? 'parent-phone-error' : undefined}
        />
        {errors.phone ? (
          <p id="parent-phone-error" className="mt-1 text-sm text-rose-600">
            {errors.phone}
          </p>
        ) : null}
      </div>

      <div>
        <label className="label" htmlFor="parent-email">
          Email
        </label>
        <input
          id="parent-email"
          className="input-field"
          type="email"
          value={values.email}
          onChange={(event) => updateField('email', event.target.value)}
          placeholder="phuhuynh@example.com"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'parent-email-error' : undefined}
        />
        {errors.email ? (
          <p id="parent-email-error" className="mt-1 text-sm text-rose-600">
            {errors.email}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500">Các trường có dấu * là bắt buộc.</p>
        <button className="btn-primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Đang tạo...' : 'Tạo phụ huynh'}
        </button>
      </div>
    </form>
  );
}
