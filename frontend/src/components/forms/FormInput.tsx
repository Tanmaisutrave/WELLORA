import React, { useState } from 'react';
import { Eye, EyeOff, ChevronDown } from 'lucide-react';

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: React.ReactNode;
}

export const FormInput = React.forwardRef<HTMLInputElement, FormInputProps>(({
  label, error, hint, icon, type, className = '', ...props
}, ref) => {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className="w-full">
      {label && (
        <label className="form-label" htmlFor={props.id ?? props.name}>
          {label}
          {props.required && <span className="text-error ml-0.5">*</span>}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary-text pointer-events-none">
            {icon}
          </div>
        )}
        <input
          {...props}
          ref={ref}
          id={props.id ?? props.name}
          type={inputType}
          className={`form-input ${icon ? 'pl-10' : ''} ${isPassword ? 'pr-10' : ''} ${
            error ? 'border-error focus:border-error focus:ring-error/20' : ''
          } ${className}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(v => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary-text hover:text-aubergine transition-colors"
            tabIndex={-1}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
      {error && <p className="form-error">{error}</p>}
      {!error && hint && <p className="text-xs text-secondary-text mt-1">{hint}</p>}
    </div>
  );
});
FormInput.displayName = 'FormInput';

interface FormSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
  placeholder?: string;
}

export const FormSelect = React.forwardRef<HTMLSelectElement, FormSelectProps>(({
  label, error, options, placeholder, className = '', ...props
}, ref) => (
  <div className="w-full">
    {label && (
      <label className="form-label" htmlFor={props.id ?? props.name}>
        {label}
        {props.required && <span className="text-error ml-0.5">*</span>}
      </label>
    )}
    <div className="relative">
      <select
        {...props}
        ref={ref}
        id={props.id ?? props.name}
        className={`form-input appearance-none cursor-pointer pr-9 ${
          error ? 'border-error focus:border-error focus:ring-error/20' : ''
        } ${className}`}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary-text pointer-events-none" />
    </div>
    {error && <p className="form-error">{error}</p>}
  </div>
));
FormSelect.displayName = 'FormSelect';

interface FormTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const FormTextarea = React.forwardRef<HTMLTextAreaElement, FormTextareaProps>(({
  label, error, hint, className = '', ...props
}, ref) => (
  <div className="w-full">
    {label && (
      <label className="form-label" htmlFor={props.id ?? props.name}>
        {label}
        {props.required && <span className="text-error ml-0.5">*</span>}
      </label>
    )}
    <textarea
      {...props}
      ref={ref}
      id={props.id ?? props.name}
      className={`form-input resize-none ${
        error ? 'border-error focus:border-error focus:ring-error/20' : ''
      } ${className}`}
    />
    {error && <p className="form-error">{error}</p>}
    {!error && hint && <p className="text-xs text-secondary-text mt-1">{hint}</p>}
  </div>
));
FormTextarea.displayName = 'FormTextarea';
