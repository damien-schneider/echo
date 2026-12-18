import { H2, List, P } from "@/components/ui/typography";
import { type ContentNode, parseContent } from "@/features/blog/parse-content";

// Posts use the same prose components as the legal pages, so every long read on the site looks alike.
function ContentBlock({ node }: { node: ContentNode }) {
  if (node.type === "heading") {
    return <H2>{node.text}</H2>;
  }
  if (node.type === "list") {
    return (
      <List>
        {node.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </List>
    );
  }
  return <P className="whitespace-pre-line">{node.text}</P>;
}

export function PostContent({ content }: { content: string }) {
  return (
    <div>
      {parseContent(content).map((node) => (
        <ContentBlock key={node.key} node={node} />
      ))}
    </div>
  );
}
