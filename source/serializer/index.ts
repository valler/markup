import type { MuNode, MuElement, MuComment, MuText } from "../types/index.ts";

const htmlEncode = (x: string) => (x
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&apos;")
);

const Text = (x: MuText, out: string[]) => {
  out.push(htmlEncode(x.data));
}

const Raw = (x: MuText, out: string[]) => {
  out.push(x.data);
}

const Comment = ({ data }: MuComment, out: string[]) => {
  out.push("<!--");
  if (data.startsWith(">") || data.startsWith("->")) out.push(" ");
  out.push(data, "-->");
}

const buf: string[] = [];

const Element = (x: MuElement, out: string[]) => {
  const { tag, attributes, dataset, aria, nodes } = x;
  out.push("<", tag);

  if (attributes) for (const [k, v] of Object.entries(attributes))
    out.push(" ", k, '="', htmlEncode(v), '"');

  if (aria) for (const [k, v] of Object.entries(aria))
    out.push(" ", "aria-", k, '="', htmlEncode(v), '"');

  if (dataset) for (const [k, v] of Object.entries(dataset)) out.push(
    " ",
    "data-",
    /[A-Z]/.test(k) ? k.replace(/[A-Z]/g, (x) => `-${x.toLowerCase()}`) : k,
    '="',
    htmlEncode(v),
    '"',
  );

  if (nodes) {
    out.push(">");
    if (tag === "script" || tag === "style") {
      // anything but text is ignored
      for (const node of nodes) if (node.type === "text") Raw(node, out);
    } else if (tag === "title" || tag === "textarea") {
      for (const node of nodes) {
        if (node.type === "text") Text(node, out);
        else {
          // Handle comments and elements gracefully
          out.push(htmlEncode(Node(node, buf)));
          buf.length = 0;
        }
      }
    } else for (const node of nodes) HTML(node, out);
    out.push("</", tag, ">");
  } else {
    out.push("/>");
  }
}

const HTML = (x: MuNode, out: string[]) => {
  let S: any = Element;
  if (x.type === "text") S = Text;
  else if (x.type === "comment") S = Comment;
  S(x, out);
  return out;
}

const Frag = (x: MuNode[], out: string[] = []) => {
  for (const node of x) HTML(node, out);
  return out.join("");
}

const Node = (x: MuNode, out: string[] = []) => HTML(x, out).join("");

const Doc = (x: MuNode[] | MuNode, out = ["<!doctype html>"]) => {
  Array.isArray(x) ? Frag(x, out) : HTML(x, out);
  return out.join("");
}

export { Doc, Frag, Node };
