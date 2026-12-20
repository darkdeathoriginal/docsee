export default function Spinner({ inline = false }) {
  if (inline) {
    return <span className="spinner spinner--inline" aria-hidden="true" />;
  }
  return (
    <div className="loading" role="status">
      <div className="spinner" />
      <span className="sr-only">Loading</span>
    </div>
  );
}
