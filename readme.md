# Markup

Markup parser, serializer, POJO DOM factories, including a template binder.

Simple, easy, modular.

Capable of handling HTML, XHTML and SVG.

## Modules

- [Parser](source/parser)
- [Serializer](source/serializer)
- [Factory](source/factory)
- [Binder](source/binder)
- [Types](source/types)

## DOM

Optimized for static elements:
On the surface, nodes and attributes are POJOs, not maps. DOM mutation should
happen primarily at the node and attribute value level. Aim to keep node shapes
constant down to the attribute level. For work beyond static shapes, the binder
is there to keep things declarative.

Optimized for server side templating, parsing and serialization:
Consider every fragment a template whenever you wish. Regarding element shapes,
template elements are simply normal elements with a `template` tag name.
If you have to distinguish template element content from other content, the
tag name is the only indicator the structure has to offer.

Everything is a node or a fragment: Nodes include text, comments and elements.
No other nodes exist. Serializing as documents is a serializer decision.

Child node lists of all elements are nullable. This feature is used by the
parser and serializer to distinguish self-closing elements from normal elements,
but has no semantics for the DOM. You can use it however best fits your code.

Nodes have parents:
Traversal, type safety when parenting and serialization to markup win over JSON.

Element properties, attributes, aria and custom data are isolated from each
other by element shape: `{ type, tag, attributes, dataset, aria, nodes, parent }`.

## Development

Package manager scripts to use via your package or engine.
Examples show engine usage.


Type checking:

```sh
node --run check
```

Unit testing:

```sh
node --run test
```

Unit testing with coverage:

```sh
node --run cover
```

Building:

```sh
node --run build
```

Running type check, build, and tests together:

```sh
node --run ci
```

The package builds TypeScript sources into `dist/` and exports compiled
JavaScript and `.d.ts` declarations for each module subpath.
