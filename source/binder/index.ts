import { Text } from "../factory/index.ts";
import type { Maybe, MuNode, MuElement, MuParent, BinderDataUnion }
  from "../types/index.ts";

type AttrMap = Map<string, string>;
type DataMap = Map<string, string>;
type Directive = (typeof directives)[number];
type Readers = { [K in Directive]: (x: DataMap) => string };
type ParsedPathDirective = [string, ...string[]];
type PathBinder = (x: BinderDataUnion) => void;
type BinderQueue = [PathBinder, Maybe<ParsedPathDirective>][];

interface ParsedItemDirective {
  type: "ParsedItemDirective";
  key: string;
  val: ParsedPathDirective;
}

interface ParsedPropDirective {
  type: "ParsedPropDirective";
  attr: Maybe<PropTree>;
  aria: Maybe<PropTree>;
  data: Maybe<PropTree>;
}

interface BoundProp {
  type: "BoundProp";
  key: string;
  val: BinderDataUnion;
}

interface PropTree {
  type: "PropTree";
  prop: string;
  key: Maybe<string>;
  nodes: PropTree[];
}

const isObject = (x: unknown) => x != null && typeof x === "object";

const CamelCase = (string: string) => /-[a-z]/i.test(string)
  ? string.replace(/-[a-z]/ig, x => x[1]!.toUpperCase())
  : string;

const directives = [ "each", "item", "cond", "wrap", "spot", "swap", "slot",
  "attr", "aria", "data", "prop", "mode",
] as const;

const Prefixed = (prefix: string, x: Directive) => (prefix
  ? `${prefix}${x.replace(/./, x => x.toUpperCase())}`
  : x
);

const Reader = (dataMap: DataMap, directive: string) => {
  const value = dataMap.get(directive);
  if (!(typeof value === "string")) return "";
  dataMap.set(directive, "");
  return value ? value.trim() : "";
};

const Readers = (prefix: string) => Object.fromEntries(directives.map(
  k => [k, (x: DataMap) => Reader(x, Prefixed(prefix, k))]
)) as Readers;

const ParsedPathDirective = (source: string): Maybe<ParsedPathDirective> => {
  const segments = source.split(".").map(x => x.trim());
  return segments.includes("") ? null : segments as ParsedPathDirective;
};

const ParsedItemDirective = (source: string): Maybe<ParsedItemDirective> => {
  let key = "", value = "";
  if (source.includes(":")) {
    ([key, value] =
      source.split(":").map(x => x.trim()) as [string, string]);
  } else {
    value = source;
  }
  const val = ParsedPathDirective(value);

  if (!val)
    return;

  if (!key)
    key = val.at(-1)!;

  return { type: "ParsedItemDirective", key, val };
};

const NormalizedDataPropKey = (x: string) => (/.{5}-[a-z]/i.test(x)
  ? x.slice(5).replace(/-[a-z]/gi, x => x[1]!.toUpperCase())
  : x.slice(5)
);

const NormalizedAriaPropKey = (x: string) => x.slice(5);

const PropTree = (entries: ParsedItemDirective[]) => {
  const tree: PropTree = {
    type: "PropTree",
    prop: "",
    key: null,
    nodes: [],
  };
  for (const { key, val } of entries) {
    const lastIndex = val.length - 1;
    let next = tree;
    for (const [index, prop] of val.entries()) {
      const { nodes } = next;
      const node = nodes.find(x => x.prop === prop);
      if (node) {
        next = node;
      } else {
        next = {
          type: "PropTree",
          prop,
          key: null,
          nodes: [],
        };
        nodes.push(next);
      }
      if (index === lastIndex) {
        next.key = key;
      }
    }
  }
  return tree;
};

const ParsedPropDirective = (source: string): Maybe<ParsedPropDirective> => {
  const items = source.split(";").map(ParsedItemDirective)
    .filter(x => x) as ParsedItemDirective[];
  const attrItems = items.filter(x => {
    const { key } = x!;
    return !key.startsWith("data-") && !key.startsWith("aria-");
  });
  const dataItems = items.filter(x => x!.key.startsWith("data-")).map(x => ({
    ...x!, key: NormalizedDataPropKey(x!.key)
  }));
  const ariaItems = items.filter(x => x!.key.startsWith("aria-")).map(x => ({
    ...x!, key: NormalizedAriaPropKey(x!.key)
  }));
  const attr = (attrItems.length > 0 ? PropTree(attrItems) : null);
  const data = (dataItems.length > 0 ? PropTree(dataItems) : null);
  const aria = (ariaItems.length > 0 ? PropTree(ariaItems) : null);
  return (attr || data || aria
    ? { type: "ParsedPropDirective", attr, data, aria }
    : null
  );
};

const ParsedModeDirective = (source: string): Maybe<"skip" | "pick"> =>
  source === "skip" || source === "pick" ? source : null;

const ParsedDirectives = {
  each: ParsedItemDirective,
  item: ParsedItemDirective,
  cond: ParsedPathDirective,
  wrap: ParsedPathDirective,
  spot: ParsedPathDirective,
  swap: ParsedPathDirective,
  slot: ParsedPathDirective,
  attr: ParsedPathDirective,
  aria: ParsedPathDirective,
  data: ParsedPathDirective,
  prop: ParsedPropDirective,
  mode: ParsedModeDirective,
};

const Scope = (prop: string, stack: object[]): Maybe<object> =>
  stack.findLast(scope => Object.hasOwn(scope, prop));

const PathLookup = (stack: object[]) => (path: ParsedPathDirective) => {
  const prop = path[0]!;
  let next = Scope(prop, stack);
  if (!next) return;

  let allMatch = true;
  for (const key of path) {
    allMatch &&= isObject(next) && Object.hasOwn(next, key);
    if (!allMatch)
      return;
    next = next![key as keyof object] as Maybe<object>;
  }
  return next as BinderDataUnion;
};

const PropTraversal = (
  x: PropTree,
  stack: object[],
  key: Maybe<string>,
  val: BinderDataUnion,
  out: BoundProp[],
) => {
  if (key)
    out.push({ type: "BoundProp", key, val });
  if (isObject(val))
    for (const node of x.nodes) {
      const value = val[node.prop as keyof object];
      PropTraversal(node, stack, node.key, value, out);
    }
};

const PropSequence = (x: PropTree, stack: object[]) => {
  const out: BoundProp[] = [];
  for (const node of x.nodes) {
    const prop = node.prop as keyof object;
    const scope = Scope(prop, stack);
    if (scope)
      PropTraversal(node, stack, node.key, scope[prop], out);
  }
  return out;
};

const PropLookup = (
  prop: ParsedPropDirective,
  type: "attr" | "aria" | "data",
  stack: object[]
) => (prop[type]
  ? PropSequence(prop[type], stack)
  : []
);

const Insertion = (node: MuNode, parent: Maybe<MuParent>, out: MuNode[]) => {
  node.parent = parent;
  out.push(node);
}

const NodeClone = (node: MuNode, parent: Maybe<MuParent>, out: MuNode[]) => {
  out.push({ ...node, parent });
}

const Attribute = (map: AttrMap, key: string, value: unknown) => {
  if (valueCreatesText(value))
    map.set(key, value);
  else if (valueEmptiesTarget(value))
    map.set(key, "")
  else if (valueRemovesTarget(value))
    map.delete(key);
};

const isValue = (x: unknown) => x != null;

const valueRemovesTarget = (x: unknown) => x === false;

const valueEmptiesTarget = (x: unknown) => x === true || x === "";

const valueRemovesOrEmptiesTarget = (x: unknown) =>
  valueRemovesTarget(x) || valueEmptiesTarget(x);

const valueCreatesText = (x: unknown) => typeof x === "string";

const Binder = (prefix = "bind") => {
  const readers = Readers(CamelCase(prefix));

  const ElementBinder = (
    node: MuElement,
    parent: Maybe<MuParent>,
    stack: object[],
    out: MuNode[],
    emitting = true,
  ) => {
    const dataMap = new Map<string, string>(Object.entries(node.dataset));
    const mode = ParsedDirectives.mode(readers.mode(dataMap));
    const nextEmitting = mode === "skip" ? false : mode === "pick" ? true : emitting;

    const Nodes = (
      nodes: MuNode[],
      parent: Maybe<MuParent>,
      out: MuNode[],
      emit = true,
    ) => {
      for (const node of nodes) {
        if (node.type === "element")
          ElementBinder(node, parent, stack, out, emit);
        else if (emit)
          NodeClone(node, parent, out);
      }
    };

    if (!nextEmitting) {
      if (node.nodes)
        Nodes(node.nodes, parent, out, false);
      return;
    }

    const each = ParsedDirectives.each(readers.each(dataMap));
    const item = ParsedDirectives.item(readers.item(dataMap));
    const cond = ParsedDirectives.cond(readers.cond(dataMap));
    const wrap = ParsedDirectives.wrap(readers.wrap(dataMap));
    const spot = ParsedDirectives.cond(readers.spot(dataMap));
    const swap = ParsedDirectives.swap(readers.swap(dataMap));
    const slot = ParsedDirectives.slot(readers.slot(dataMap));
    const attr = ParsedDirectives.attr(readers.attr(dataMap));
    const aria = ParsedDirectives.aria(readers.aria(dataMap));
    const data = ParsedDirectives.data(readers.data(dataMap));
    const prop = ParsedDirectives.prop(readers.prop(dataMap));
    const StackedPathLookup = PathLookup(stack);

    const TextBinder = (value: string) => {
      out.push(Text(value, parent));
    };

    const PropBinder = (
      prop: ParsedPropDirective,
      maps: ["attr" | "aria" | "data", AttrMap][],
    ) => {
      for (const [type, map] of maps) {
        for (const { key, val } of PropLookup(prop, type, stack)) {
          Attribute(map, key, val);
        }
      }
    };

    const AttributeBinder = (path: ParsedPathDirective, map: AttrMap) => {
      const attributes = StackedPathLookup(path);

      if (isObject(attributes)) {
        for (const key in attributes)
          Attribute(map, key, attributes[key as keyof object]);
      } else if (valueRemovesTarget(attributes)) {
        map.clear();
      } else if (valueEmptiesTarget(attributes)) {
        for (const [key] of map)
          map.set(key, "");
      } else if (valueCreatesText(attributes)) {
        for (const [key] of map)
          map.set(key, attributes);
      }
    };

    const Instance = () => {
      const attrMap =
        new Map<string, string>(Object.entries(node.attributes));
      const ariaMap =
        new Map<string, string>(Object.entries(node.aria));

      if (attr)
        AttributeBinder(attr, attrMap);
      if (aria)
        AttributeBinder(aria, ariaMap);
      if (data)
        AttributeBinder(data, dataMap);
      if (prop)
        PropBinder(prop, [
          ["attr", attrMap],
          ["aria", ariaMap],
          ["data", dataMap],
        ]);

      const elem = {
        ...node,
        attributes: Object.fromEntries(attrMap),
        dataset: Object.fromEntries(dataMap),
        aria: Object.fromEntries(ariaMap),
        parent,
      };
      out.push(elem);
      return elem;
    };

    const SpotBinder = (value: BinderDataUnion) => {
      if (valueRemovesOrEmptiesTarget(value)) {
        // noop
      } else if (valueCreatesText(value)) {
        TextBinder(value);
      } else if (Array.isArray(value)) {
        for (const next of value)
          Insertion(next as MuNode, parent, out);
      } else if (isObject(value)) {
        Insertion(value as MuNode, parent, out);
      }
    };

    const Swapper = (nodes: Maybe<MuNode[]>, swap: MuNode) => {
      if (nodes && (swap as MuParent).nodes) {
        Insertion(swap, parent, out);
        Nodes(nodes, swap as MuParent, (swap as MuParent).nodes);
      } else {
        Insertion(swap, parent, out);
      }
    };

    const SwapBinder = (value: BinderDataUnion) => {
      if (valueRemovesOrEmptiesTarget(value)) {
        if (node.nodes)
          Nodes(node.nodes, parent, out);
      } else if (valueCreatesText(value)) {
        TextBinder(value);
      } else if (Array.isArray(value)) {
        const { nodes } = node;
        for (const next of value)
          Swapper(nodes, next as MuNode);
      } else if (isObject(value)) {
        Swapper(node.nodes, value as MuNode);
      }
    };

    const SlotBinder = (value: BinderDataUnion) => {
      if (node.nodes) {
        if (valueRemovesOrEmptiesTarget(value)) {
          const elem = Instance();
          elem.nodes = [];
        } else if (valueCreatesText(value)) {
          const elem = Instance();
          const text = Text(value);
          elem.nodes = [text];
          text.parent = elem as MuParent;
        } else if (Array.isArray(value)) {
          const elem = Instance();
          elem.nodes = value as MuNode[];
          for (const node of elem.nodes)
            node.parent = elem as MuParent;
        } else if (isObject(value)) {
          const elem = Instance();
          elem.nodes = [value as MuNode];
          (value as MuNode).parent = elem as MuParent;
        }
      }
    };

    const DefaultBinder = () => {
      const elem = Instance() as MuParent;
      if (node.nodes)
        Nodes(node.nodes, elem, elem.nodes = []);
    }

    const BinderQueue = () => {
      let none = true;
      const queue: BinderQueue = [
        [SpotBinder, spot],
        [SwapBinder, swap],
        [SlotBinder, slot],
      ];
      for (const [CurrentBinder, path] of queue) {
        if (path) {
          const some = StackedPathLookup(path);
          if (isValue(some)) {
            CurrentBinder(some);
            none = false;
          }
        }
      }
      if (none)
        DefaultBinder();
    }

    const Wrapper = (value: MuNode) => {
      if ((value as MuParent).nodes) {
        Insertion(value, parent, out);
        parent = value as MuParent;
        out = (value as MuParent).nodes;
      } else {
        Insertion(value, parent, out);
      }
    };

    const Wrapping = (value: BinderDataUnion) => {
      let done = false;
      if (valueRemovesOrEmptiesTarget(value)) {
        // noop
      } else if (valueCreatesText(value)) {
        TextBinder(value);
      } else if (Array.isArray(value)) {
        const currentParent = parent;
        const currentOut = out;
        for (const next of value) {
          Wrapper(next as MuNode);
          BinderQueue();
          parent = currentParent;
          out = currentOut;
        }
        done = value.length > 0;
      } else if (isObject(value)) {
        Wrapper(value as MuNode);
      }
      if (!done)
        BinderQueue();
    }

    const WrapBinder = () => {
      if (wrap) {
        const some = StackedPathLookup(wrap);
        isValue(some)
          ? Wrapping(some)
          : BinderQueue();
      } else
        BinderQueue();
    }

    const CondBinder = () => {
      if (!cond || !valueRemovesTarget(StackedPathLookup(cond)))
        WrapBinder();
    };

    const ScopeBinder = (key: string, val: BinderDataUnion) => {
      stack.push({ [key]: val });
      CondBinder();
      stack.pop();
    };

    const EachItemBinder = () => {
      if (each) {
        const items = StackedPathLookup(each.val);
        if (isObject(items))
          for (const v of Object.values(items))
            ScopeBinder(each.key, v);
        else
          CondBinder();
      } else if (item) {
        ScopeBinder(item.key, StackedPathLookup(item.val));
      } else {
        CondBinder();
      }
    };

    EachItemBinder();
  }

  const ScopedElementBinder = (
    node: MuElement,
    parent: Maybe<MuParent>,
    stack: object[],
    value: object,
    out: MuNode[],
  ) => {
    stack.push(value);
    ElementBinder(node, parent, stack, out);
    stack.pop();
  };

  const Binding = (
    node: MuElement,
    parent: Maybe<MuParent>,
    stack: object[],
    value: Maybe<object>,
    out: MuNode[],
  ) => {
    if (Array.isArray(value)) {
      for (const next of value)
        ScopedElementBinder(node, parent, stack, next, out);
    } else if (isObject(value)) {
      ScopedElementBinder(node, parent, stack, value, out);
    } else {
      ElementBinder(node, parent, stack, out);
    }
  };

  const Bind = (
    template: MuNode[],
    value: Maybe<object | string | boolean>,
    parent: Maybe<MuParent> = null
  ): MuNode[] => {
    if (valueRemovesOrEmptiesTarget(value))
      return [];

    if (valueCreatesText(value))
      return [Text(value, parent)];

    const stack: object[] = [];
    const out: MuNode[] = parent?.nodes ?? [];

    for (const node of template) {
      node.type === "element"
        ? Binding(node, parent, stack, value, out)
        : NodeClone(node, parent, out);
    }

    return out;
  };

  return Bind;
};

const Extract = (
  template: MuNode[],
  prefix = "bind",
  parent: Maybe<MuParent> = null,
): MuNode[] => {
  const modeKey = Prefixed(CamelCase(prefix), "mode");
  const out: MuNode[] = parent?.nodes ?? [];

  const Walk = (
    nodes: MuNode[],
    curParent: Maybe<MuParent>,
    curOut: MuNode[],
    emitting: boolean,
  ) => {
    for (const node of nodes) {
      if (node.type !== "element") {
        if (emitting) NodeClone(node, curParent, curOut);
        continue;
      }
      const mode = ParsedModeDirective(node.dataset[modeKey] ?? "");
      const nextEmitting =
        mode === "skip" ? false : mode === "pick" ? true : emitting;

      if (!nextEmitting) {
        if (node.nodes) Walk(node.nodes, curParent, curOut, false);
        continue;
      }

      const dataset = mode
        ? { ...node.dataset, [modeKey]: "" }
        : { ...node.dataset };
      const elem: MuElement = {
        ...node,
        attributes: { ...node.attributes },
        aria: { ...node.aria },
        dataset,
        parent: curParent,
        nodes: node.nodes ? [] : null,
      };
      curOut.push(elem);
      if (node.nodes) Walk(node.nodes, elem as MuParent, elem.nodes!, true);
    }
  };

  Walk(template, parent, out, true);
  return out;
};

const Bind = Binder();

export { Bind, Binder, Extract }
