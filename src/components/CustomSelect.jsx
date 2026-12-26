import { useEffect, useRef, useState } from 'react';

export function CustomSingleSelect({
  id,
  label,
  placeholder,
  options,
  value,
  onChange,
  hasError,
  errorMessage,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const groupRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (groupRef.current && !groupRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  const groupClasses = [
    'form-group',
    'custom-select-group',
    isOpen ? 'is-open' : '',
    value ? 'has-value' : '',
    hasError ? 'has-error' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div ref={groupRef} className={groupClasses} id={id}>
      <div className="custom-select">
        <div
          className="custom-select-trigger"
          role="button"
          tabIndex={0}
          aria-expanded={isOpen}
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen((prev) => !prev);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsOpen((prev) => !prev);
            }
          }}
        >
          <span className="custom-select-placeholder">{value || placeholder}</span>
          <span className="custom-select-arrow" />
        </div>

        <div
          className="custom-select-options"
          data-lenis-prevent
          data-lenis-prevent-wheel
          data-lenis-prevent-touch
        >
          {options.map((opt) => (
            <div
              key={opt}
              className={`custom-select-option${value === opt ? ' selected' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                onChange(opt);
                setIsOpen(false);
              }}
            >
              {opt}
            </div>
          ))}
        </div>
      </div>
      <label className="form-label">{label}</label>
      {errorMessage && <span className="error-msg">{errorMessage}</span>}
    </div>
  );
}

export function CustomMultiSelect({
  id,
  label,
  placeholder,
  options,
  selected,
  onChange,
  otherText,
  onOtherTextChange,
  maxItems,
  onMaxExceeded,
  hasError,
  errorMessage,
  errorId,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const groupRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (groupRef.current && !groupRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  const toggleOption = (opt) => {
    const isChecked = selected.includes(opt);
    if (!isChecked && maxItems && selected.length >= maxItems) {
      if (onMaxExceeded) onMaxExceeded();
      return;
    }
    const next = isChecked ? selected.filter((item) => item !== opt) : [...selected, opt];
    onChange(next);
  };

  const displayValues = selected.map((val) => {
    if (val === 'Other' && otherText?.trim()) {
      return `Other: ${otherText.trim()}`;
    }
    return val;
  });

  const groupClasses = [
    'form-group',
    'custom-select-group',
    'custom-multiselect-group',
    isOpen ? 'is-open' : '',
    selected.length > 0 ? 'has-value' : '',
    hasError ? 'has-error' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div ref={groupRef} className={groupClasses} id={id}>
      <div className="custom-select">
        <div
          className="custom-select-trigger"
          role="button"
          tabIndex={0}
          aria-expanded={isOpen}
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen((prev) => !prev);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsOpen((prev) => !prev);
            }
          }}
        >
          <span className="custom-select-placeholder">
            {displayValues.length > 0 ? displayValues.join(', ') : placeholder}
          </span>
          <span className="custom-select-arrow" />
        </div>

        <div
          className="custom-select-options"
          data-lenis-prevent
          data-lenis-prevent-wheel
          data-lenis-prevent-touch
        >
          {options.map((opt) => {
            const isChecked = selected.includes(opt);
            const inputId = `${id}-${opt.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
            return (
              <div
                key={opt}
                className={`custom-select-option checkbox-option${isChecked ? ' selected' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'LABEL') {
                    toggleOption(opt);
                  }
                }}
              >
                <input
                  type="checkbox"
                  id={inputId}
                  checked={isChecked}
                  onChange={() => toggleOption(opt)}
                />
                <label htmlFor={inputId}>
                  {opt === 'Other' ? (
                    <>
                      Other:{' '}
                      <input
                        type="text"
                        className="form-group-text-input"
                        placeholder="Specify"
                        value={otherText || ''}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => onOtherTextChange && onOtherTextChange(e.target.value)}
                      />
                    </>
                  ) : (
                    opt
                  )}
                </label>
              </div>
            );
          })}
        </div>
      </div>
      <label className="form-label">{label}</label>
      {errorMessage && (
        <span
          className="error-msg"
          id={errorId}
          style={
            hasError
              ? { opacity: 1, height: 'auto' }
              : { opacity: 0, height: 0 }
          }
        >
          {errorMessage}
        </span>
      )}
    </div>
  );
}
