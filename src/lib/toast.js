import { createContext, useContext } from "react";

export const ToastContext = createContext(null);

/*
 * showToast({ type, title, detail }) with type success | error | info
 * showError("Couldn't stop web", err) for a failed action
 */
export function useToast() {
  return useContext(ToastContext);
}
