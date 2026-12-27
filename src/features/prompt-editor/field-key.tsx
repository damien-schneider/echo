import type { LabelHTMLAttributes } from "react";

type FieldKeyProps = Pick<
  LabelHTMLAttributes<HTMLLabelElement>,
  "children" | "htmlFor" | "id"
>;

export const FieldKey = ({ children, htmlFor, id }: FieldKeyProps) => (
  <label className="type-row-desc text-e-fg-3" htmlFor={htmlFor} id={id}>
    {children}
  </label>
);
