/* Turns a caught error into the part worth reading. */
export function errorText(err) {
  // fetch rejects with a TypeError when the server can't be reached
  if (err instanceof TypeError) return "DocSee's server can't be reached.";
  // Docker errors arrive as "(HTTP code 409) conflict - the actual reason"
  return (err?.message || "")
    .replace(/^\(HTTP code \d+\) .*? - /, "")
    .trim();
}
