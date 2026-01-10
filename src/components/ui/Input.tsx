import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  prefix?: string;
  suffix?: string;
  helperText?: string;
}

export function Input({ label, prefix, suffix, helperText, className, ...props }: InputProps) {
  // Garante que o valor nunca seja undefined para evitar o erro de "uncontrolled input"
  // Se props.value for undefined, usamos string vazia
  const safeValue = props.value === undefined ? '' : props.value;

  return (
    <div className={className}>
      <label className="block text-sm font-medium text-slate-700 mb-1">
        {label}
      </label>
      <div className="relative rounded-md shadow-sm">
        {prefix && (
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <span className="text-slate-500 sm:text-sm">{prefix}</span>
          </div>
        )}
        <input
          className={`block w-full rounded-md border-slate-300 py-2 text-slate-900 ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-primary-600 sm:text-sm sm:leading-6 ${prefix ? 'pl-10' : 'pl-3'} ${suffix ? 'pr-12' : 'pr-3'}`}
          {...props}
          value={safeValue}
        />
        {suffix && (
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
            <span className="text-slate-500 sm:text-sm">{suffix}</span>
          </div>
        )}
      </div>
      {helperText && (
        <p className="mt-1 text-xs text-slate-500">{helperText}</p>
      )}
    </div>
  );
}
