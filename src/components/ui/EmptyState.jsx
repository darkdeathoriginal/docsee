import Icon from "./Icon";

export default function EmptyState({ icon, title, children, action }) {
  return (
    <div className="empty">
      {icon && <Icon name={icon} />}
      {title && <h2>{title}</h2>}
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}
