import { Fragment } from "react";

/* Lets an image reference wrap after a slash or before its tag, not mid-word. */
export default function BreakPath({ children }) {
  return children.split(/(?<=\/)|(?=:)/).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {part}
    </Fragment>
  ));
}
