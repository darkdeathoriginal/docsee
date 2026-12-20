import Icon from "./Icon";
import Spinner from "./Spinner";

/* variant: primary | secondary | quiet | danger | danger-quiet | on-hull */
export default function Button({
  variant = "secondary",
  size,
  icon,
  loading = false,
  disabled = false,
  className = "",
  type = "button",
  children,
  ...rest
}) {
  const classes = [
    "btn",
    `btn--${variant}`,
    size && `btn--${size}`,
    !children && "btn--icon",
    className,
  ];
  return (
    <button
      type={type}
      className={classes.filter(Boolean).join(" ")}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <Spinner inline /> : icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

/* An icon alone always needs a label: it names the button and its tooltip. */
export function IconButton({ label, variant = "quiet", size = "sm", ...rest }) {
  return (
    <Button
      variant={variant}
      size={size}
      aria-label={label}
      title={label}
      {...rest}
    />
  );
}
