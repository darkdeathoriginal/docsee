import { useId } from "react";

export default function Field({ label, onChange, ...rest }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="text"
        onChange={(e) => onChange(e.target.value)}
        {...rest}
      />
    </div>
  );
}
