import { useId } from 'react'

export function OtpInput({
  value,
  onChange,
  label = 'Verification code',
  hint = 'Enter the code sent to you.',
  required = true,
}) {
  const inputId = useId()
  const hintId = `${inputId}-hint`

  return (
    <div className="field">
      <label htmlFor={inputId}>{label}</label>
      <span id={hintId} className="field-hint">
        {hint}
      </span>
      <input
        id={inputId}
        name="otp"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        required={required}
        aria-describedby={hintId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}

export default OtpInput
