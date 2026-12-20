export default function PageHeader({
  title,
  description,
  badge,
  back,
  children,
}) {
  return (
    <header className="page-header">
      {back && <div className="page-header__back">{back}</div>}
      <div>
        <div className="page-header__title">
          <h1>{title}</h1>
          {badge}
        </div>
        {description && <p className="page-header__desc">{description}</p>}
      </div>
      {children && <div className="page-header__actions">{children}</div>}
    </header>
  );
}
