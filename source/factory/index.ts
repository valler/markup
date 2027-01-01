import type {
  Maybe,
  MuNode,
  MuRoot,
  MuText,
  MuComment,
  MuElement,
  MuVoidElement,
  MuParent,
  MuProps
} from "../types/index.ts";

const base: MuElement = {
  type: "element",
  tag: "",
  attributes: {},
  aria: {},
  dataset: {},
  parent: null,
  nodes: null,
} as const;

type Par = Maybe<MuParent>;
type Nod = Maybe<MuNode[]>;
type Roo = Maybe<MuRoot[]>;
type Pro = Maybe<MuProps>;
type Bin = MuNode[] | MuNode;

const VoidElement = (tag: string, p?: Pro) => {
  const e = { ...base, tag };
  if (p) {
    e.attributes = p.attributes ? { ...p.attributes } : {};
    e.aria = p.aria ? { ...p.aria } : {};
    e.dataset = p.dataset ? { ...p.dataset } : {};
    if (p.parent) e.parent = p.parent;
  } else {
    e.attributes = {};
    e.aria = {};
    e.dataset = {};
  }
  return e as MuVoidElement;
}

const Element = (tag: string, a?: Pro | Roo, b?: Roo) => {
  let props: Pro, nodes: Nod;
  if (Array.isArray(a)) {
    nodes = a;
  } else {
    props = a;
    nodes = b;
  }
  const e = VoidElement(tag, props) as any as MuParent;
  e.nodes =
    nodes ? nodes.filter(x => x).map(x => { x.parent = e; return x }) : [];
  return e;
}

const Data = (t: string, d: string, p: Par) =>
  ({ type: t, data: d, parent: p });

const Comment = (s: string, p: Par = null) =>
  Data("comment", s, p) as MuComment;

const Text = (s: string, p: Par = null) =>
  Data("text", s, p) as MuText;

const Clone = (x: Bin, deep = false, p: Par = null): Bin => {
  if (Array.isArray(x))
    return x.map(x => Clone(x, deep, p) as MuNode) as MuNode[];
  const o = { ...x, parent: p };
  if (o.type !== "element") return o as MuNode;
  const { attributes: a, aria: b, dataset: c, nodes: n } = o as MuElement;
  o.attributes = { ...a };
  o.aria = { ...b };
  o.dataset = { ...c };
  if (n) o.nodes = deep ? Clone(n, deep, o as MuParent) as MuNode[] : [];
  return o as MuNode;
}
export { Text, Comment, Element, VoidElement, Clone }
