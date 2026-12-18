import { type ContentNode, parseContent } from "@/features/blog/parse-content";

function ContentBlock({ node }: { node: ContentNode }) {
  if (node.type === "heading") {
    return (
      <h2 className="type-prose-heading mt-14 text-e-fg-1 first:mt-0">
        {node.text}
      </h2>
    );
  }
  if (node.type === "list") {
    return (
      <ul className="type-lead flex flex-col gap-2.5 text-e-fg-2 leading-[1.65]">
        {node.items.map((item) => (
          <li className="relative pl-5" key={item}>
            <span
              aria-hidden="true"
              className="absolute top-[0.7em] left-1 size-[5px] rounded-full bg-e-fg-3"
            />
            {item}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <p className="type-lead whitespace-pre-line text-e-fg-2 leading-[1.75]">
      {node.text}
    </p>
  );
}

export function PostContent({ content }: { content: string }) {
  return (
    <div className="flex flex-col gap-5">
      {parseContent(content).map((node) => (
        <ContentBlock key={node.key} node={node} />
      ))}
    </div>
  );
}
