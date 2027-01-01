import type { MuNode, MuElement, MuParent, MuRoot } from "../types/index.ts";
import { Text, Comment, Element, VoidElement } from "../factory/index.ts";

const context = <T>(parse: T, input: string) => ({
  parse,
  input,
  stack: [] as MuParent[],
  start: 0,
  end: 0,
  tag: "",
  attributes: new Map<string, string>(),
  aria: new Map<string, string>(),
  dataset: new Map<string, string>(),
  nodes: [] as MuRoot[],
});

type Context = ReturnType<typeof context>;

const whitespace = "\u0020\t\n\r\f".split("");
const unquotedValueBoundary = [...whitespace, ">"];
const tagNameBoundary = [...unquotedValueBoundary, "/"];
const attrNameBoundary = ["=", ...tagNameBoundary];

export const Markup = (input: string) => {
  const ctx = context(skipPreamble, input);
  while (ctx.parse === skipPreamble) ctx.parse(ctx);
  while (!isEOF(ctx)) ctx.parse(ctx);
  while (ctx.stack.length) pushNode(ctx, ctx.stack.pop()!);
  return ctx.nodes;
};

const isEOF = (ctx: Context) => ctx.start >= ctx.input.length;

const isWhitespace = (ctx: Context) => {
  const { input, end } = ctx;
  return whitespace.some(x => input.startsWith(x, end));
}

const skipWhitespace = (ctx: Context) => {
  while (ctx.end < ctx.input.length && isWhitespace(ctx)) ctx.start = ++ctx.end;
}

const skipTag = (ctx: Context) => {
  const { input } = ctx;
  while (ctx.end < input.length && !input.startsWith(">", ctx.end)) ctx.end++;
  ctx.start = ++ctx.end;
};

const skipPreamble = (ctx: Context) => {
  skipWhitespace(ctx);
  const { input, end } = ctx;
  if (input.startsWith("<!", end)) {
    input.startsWith("--", end + 2) ? (ctx.parse = parseComment) : skipTag(ctx);
    return;
  }
  ctx.parse = parseText;
}

const moveBy = (ctx: Context, amount: number) => ctx.start = ctx.end += amount;

const moveEndUntil = (ctx: Context, char: string) => {
  const { input } = ctx;
  while (ctx.end < input.length && !input.startsWith(char, ctx.end)) ctx.end++;
};

const moveEndUntilOneOf = (ctx: Context, codepoints: string[]) => {
  const { input } = ctx;
  while (ctx.end < input.length) {
    const { end } = ctx;
    if (codepoints.some(x => input.startsWith(x, end))) break;
    ctx.end++;
  }
};

const refs = ["quot;", "apos;", "lt;", "gt;", "amp;", "#"];

const MaybeEncoded = (ctx: Context) => {
  const { input } = ctx;
  const stop = ctx.end - 3;
  for (let i = ctx.start; i < stop; i++) {
    const next = i + 1;
    if (input.startsWith("&", i) && refs.some(x => input.startsWith(x, next))) {
      return true;
    }
  }
  return false;
}

const charRef = /&[#a-z0-9]+;/ig
const maxCodePoint = Number.parseInt("10FFFF", 16);
const dec = (x: string, n: number) =>
  0 <= n && n <= maxCodePoint ? String.fromCodePoint(n) : x;
const hexdec = (x: string) => dec(x, Number.parseInt(x.slice(3, -1), 16));
const decdec = (x: string) => dec(x, Number.parseInt(x.slice(2, -1), 10));
const lookupRef = {
  "&quot;": '"',
  "&apos;": "'",
  "&lt;": "<",
  "&gt;": ">",
  "&amp;": "&",
} as const;
type RefKey = keyof typeof lookupRef;
const decoder = (x: string) => {
  if (Object.hasOwn(lookupRef, x)) return lookupRef[x as RefKey]!;
  if (/^&#x/i.test(x)) return hexdec(x);
  if (/^&#/.test(x)) return decdec(x);
  return x;
}

const consume = (ctx: Context, decode?: boolean | undefined): string => {
  let value = decode
    ? ctx.input.slice(ctx.start, ctx.end).replaceAll(charRef, decoder).normalize()
    : ctx.input.slice(ctx.start, ctx.end).normalize()
  ;
  if (value.includes("\u0000")) {
    value = value.isWellFormed()
      ? value.replaceAll("\u0000", "\uFFFD")
      : value.replaceAll("\u0000", "\uFFFD").toWellFormed()
    ;
  } else if (!value.isWellFormed()) {
    value = value.toWellFormed();
  }
  ctx.start = ctx.end;
  return value;
};

const pushNode = (ctx: Context, node: MuNode) => {
  const parent = ctx.stack.at(-1);
  if (parent) {
    node.parent = parent;
    parent.nodes.push(node);
  } else {
    ctx.nodes.push(node as MuRoot);
  }
};

const pushText = (ctx: Context, parse = (_: Context) => {}) => {
  const html = consume(ctx, MaybeEncoded(ctx));
  if (html) pushNode(ctx, Text(html));
  parse(ctx);
}

const pushRaw = (ctx: Context) => {
  const raw = consume(ctx);
  if (raw) pushNode(ctx, Text(raw));
}

const alpha = "abcdefghijklmnopqrstuvwxyz";
const textBoundary = ["/", ...alpha, ...(alpha.toUpperCase()), "!", "?"];

const parseText = (ctx: Context) => {
  moveEndUntil(ctx, "<");
  const { input, end } = ctx;
  const next = end + 1;
  if (next >= input.length) {
    ctx.end = next;
    pushText(ctx);
    return;
  }
  for (const char of textBoundary) if (input.startsWith(char, next)) {
    pushText(ctx, tagParsers[char as TagParsersKey] ?? parseOpeningTag);
    return;
  }
  ctx.end++;
};

const parseOpeningTag = (ctx: Context) => {
  // skip "<" to start of tag name:
  moveBy(ctx, 1);
  ctx.attributes.clear();
  ctx.aria.clear();
  ctx.dataset.clear();
  moveEndUntilOneOf(ctx, tagNameBoundary);
  ctx.tag = consume(ctx);
  ctx.parse = parseAttribute;
};

const parseAttribute = (ctx: Context) => {
  skipWhitespace(ctx);

  const { input, end } = ctx;
  if (input.startsWith(">", end)) {
    pushElement(ctx, Element(ctx.tag));
    return;
  } else if (input.startsWith("/", end)) {
    if (ctx.input.startsWith(">", end + 1)) {
      pushElement(ctx, VoidElement(ctx.tag));
    } else {
      moveBy(ctx, 1);
    }
    return;
  }

  moveEndUntilOneOf(ctx, attrNameBoundary);
  let name = consume(ctx);
  let value = "";
  skipWhitespace(ctx);
  if (input.startsWith("=", ctx.end)) {
    moveBy(ctx, 1);
    skipWhitespace(ctx);
    if (input.startsWith('"', ctx.end)) {
      value = quoted(ctx, '"');
    } else if (input.startsWith("'", ctx.end)) {
      value = quoted(ctx, "'");
    } else {
      moveEndUntilOneOf(ctx, unquotedValueBoundary);
      value = consume(ctx, MaybeEncoded(ctx));
    }
  }

  let target;
  if (name.startsWith("aria-")) {
    target = ctx.aria;
    name = name.slice(5);
  } else if (name.startsWith("data-")) {
    target = ctx.dataset;
    name = /.{5}-[a-z]/i.test(name)
      ? name.slice(5).replace(/-[a-z]/gi, x => x[1]!.toUpperCase())
      : name.slice(5);
  } else {
    target = ctx.attributes;
  }
  if (!target.has(name)) target.set(name, value);
}

const quoted = (ctx: Context, quote: '"' | "'") => {
  moveBy(ctx, 1);
  moveEndUntil(ctx, quote);
  const value = consume(ctx, MaybeEncoded(ctx));
  moveBy(ctx, 1);
  return value;
}

const styleTagName = "style";
const scriptTagName = "script";
type RawTextElements =
| typeof styleTagName
| typeof scriptTagName
;

const titleTagName = "title";
const textareaTagName = "textarea";
type TextElements =
| typeof titleTagName
| typeof textareaTagName
;

const pushElement = (ctx: Context, element: MuElement) => {
  const { tag, attributes, aria, dataset } = ctx;
  let next = parseText;
  element.attributes = Object.fromEntries(attributes);
  element.aria = Object.fromEntries(aria);
  element.dataset = Object.fromEntries(dataset);
  if (element.nodes) {
    ctx.stack.push(element as MuParent);
    // skip ">":
    moveBy(ctx, 1);
    if (tag === styleTagName) next = parseStyle;
    else if (tag === scriptTagName) next = parseScript;
    else if (tag === titleTagName) next = parseTitle;
    else if (tag === textareaTagName) next = parseTextarea;
  } else {
    pushNode(ctx, element);
    // skip "/>":
    moveBy(ctx, 2);
  }
  ctx.parse = next;
}

const parseClosingTag = (ctx: Context) => {
  // assumes optional closing tags do not exist and
  // everything is nested correctly
  skipTag(ctx);
  const parent = ctx.stack.pop();
  if (parent) pushNode(ctx, parent);
  ctx.parse = parseText;
};

const TextParser = (push: typeof pushText) => {
  const textParser = (tag: TextElements | RawTextElements) => {
    const closingTag = `</${tag}`;
    const len = closingTag.length;
    const parseTextVariant = (ctx: Context) => {
      const { input } = ctx;
      while (ctx.end < input.length) {
        if (input.startsWith(closingTag, ctx.end)) {
          const end = ctx.end + len;
          if (tagNameBoundary.some(x => input.startsWith(x, end))) {
            push(ctx);
            parseClosingTag(ctx);
            break;
          }
        }
        ctx.end++;
      }
      if (ctx.start < ctx.end) push(ctx);
    }
    return parseTextVariant;
  }
  return textParser;
}

const Raw = TextParser(pushRaw);
const parseStyle = Raw(styleTagName);
const parseScript = Raw(scriptTagName);

const TextOnly = TextParser(pushText);
const parseTitle = TextOnly(titleTagName);
const parseTextarea = TextOnly(textareaTagName);

const v = "-->";
const n = v.length;
const parseComment = (ctx: Context) => {
  // skip "<!":
  moveBy(ctx, 2);
  if (ctx.input.startsWith("-", ctx.end + 1)) {
    // skip "--":
    moveBy(ctx, 2);
    while (ctx.end < ctx.input.length) {
      moveEndUntil(ctx, "-");
      if (ctx.input.startsWith(v, ctx.end)) {
        pushComment(ctx);
        moveBy(ctx, n);
        break;
      }
      ctx.end++;
    }
    if (ctx.start < ctx.end) pushComment(ctx);
  } else {
    skipTag(ctx);
  }
  ctx.parse = parseText;
};

const parseInstruction = (ctx: Context) => {
  // skip "<", keep "?" of "<?":
  moveBy(ctx, 1);
  moveEndUntil(ctx, ">");
  pushComment(ctx);
  moveBy(ctx, 1);
  ctx.parse = parseText;
};

const pushComment = (ctx: Context) => {
  pushNode(ctx, Comment(consume(ctx)));
};

const tagParsers = {
  "/": parseClosingTag,
  "!": parseComment,
  "?": parseInstruction,
} as const;

type TagParsersKey = keyof typeof tagParsers;

