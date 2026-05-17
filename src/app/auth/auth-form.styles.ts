export const authFormStyles = `
  form {
    display: grid;
    gap: 16px;
  }
  label {
    display: grid;
    gap: 6px;
    font-size: 13.5px;
    font-weight: 600;
    color: var(--fb-navy);
  }
  input {
    appearance: none;
    border: 1px solid var(--fb-border);
    border-radius: 8px;
    padding: 11px 13px;
    font-size: 14.5px;
    font-family: inherit;
    color: var(--fb-text);
    background: #fff;
    transition: border-color 120ms ease, box-shadow 120ms ease;
  }
  input:focus {
    outline: none;
    border-color: var(--fb-blue);
    box-shadow: 0 0 0 3px rgba(40, 110, 250, 0.18);
  }
  input[aria-invalid='true'] {
    border-color: var(--fb-danger);
  }
  .field-error {
    color: var(--fb-danger);
    font-size: 12.5px;
    font-weight: 500;
    margin-top: -2px;
  }
  .form-error {
    color: var(--fb-danger);
    background: #fdecec;
    border: 1px solid #f5c8c8;
    border-radius: 8px;
    padding: 10px 12px;
    font-size: 13.5px;
  }
  button[type='submit'] {
    margin-top: 8px;
    padding: 12px 16px;
    background: var(--fb-blue);
    color: #fff;
    border: none;
    border-radius: 8px;
    font-size: 14.5px;
    font-weight: 700;
    cursor: pointer;
    transition: background 120ms ease, transform 120ms ease;
  }
  button[type='submit']:hover:not(:disabled) {
    background: var(--fb-blue-hover);
  }
  button[type='submit']:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  .form-footer {
    margin-top: 18px;
    text-align: center;
    font-size: 13.5px;
    color: var(--fb-text-muted);
  }
  .form-footer a {
    font-weight: 600;
  }
`;
