import Icon from "./Icon";

/* An error beside the thing that failed. Use it inside dialogs and forms. */
export default function Notice({ title, children }) {
  return (
    <div className="notice" role="alert">
      <Icon name="alert" />
      <div>
        {title}
        {children && <div className="notice__detail">{children}</div>}
      </div>
    </div>
  );
}
