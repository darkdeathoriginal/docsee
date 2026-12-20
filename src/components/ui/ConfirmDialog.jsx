import Button from "./Button";
import Modal from "./Modal";

/* For actions that destroy something. Cancel takes focus, not the action. */
export default function ConfirmDialog({
  title,
  confirmLabel,
  loading,
  onConfirm,
  onClose,
  children,
}) {
  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} data-autofocus>
            Cancel
          </Button>
          <Button variant="danger" loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="stack">{children}</div>
    </Modal>
  );
}
