# Factory

The element factories are fully declarative and their use is optional.
You gain type safety by using them.

No spread syntax bloat. Factory signatures are optimized for
programmatic use of runtime input in pipelines, as well as handwritten input.
For example, you pass child nodes as an array without spreading:
`Element(tag, nodes)` is locally shorter than spreading `...nodes`, while
the usecase of hand picked child nodes is negligible.

Better caching and more control without spread:
In case compilers can optimize away array creation from spread, they should also
be able to optimize away uncached explicit arrays. Where this is not the case,
explicit arrays allow you to cache them for reuse.

Optimizations for dataflow: Nodes are endpoints with respect to dataflow,
not transforms. E.g. all attributes hold string values. You treat them as
input or output. Use factories, cloning and binding for template instantiation,
not as operators or transformers.

Optimizations for original content, logic and presentation: Factory arguments
are treated as read only. You can cache arguments passed into factories and
independently modify elements after construction for variation.
This is in particular useful for DOM composition that always happens orthogonal
to data input. The text diagram shows this, where `x` and `y` can be data or
nodes to be composed, mutating the clone.

```txt
parse | clone | t1(x) | t2(y) | serialize
```

You have explicit control over when you want immutability by defining your
transforms accordingly. Either they use factories or clones, or they don't.
Feel encouraged to use everything the language has to offer to your benefit.

Consider cloning and template functions to be factories.
A template function is often just a factory that parses and
clones a template under the hood with or without data binding.

```ts
import text from "./index.html" with { type: "text" };
import { Markup } from "@valler/markup/parser";
import { Clone } from "@valler/markup/factory";
import type { MuRootParent } from "@valler/markup/types";

const template = Markup(text)[0] ?? TemplateError();
template.nodes ?? TemplateError();
const deep = true;
export const Template = () => Clone(template, deep) as MuRootParent;
```

This allows you to efficiently create multiple
pipelines based off of the same underlying template
with object creation only at template instantiation.

```txt
template1 | t1 | t2 | t3 | serialize
template2 | t2 | t3 | t1 | serialize
template3 | t3 | t1 | t2 | serialize
```

And it allows for diverging paths later down the line.
Whether or not it is safe to mutate the template in one of the
paths, instead of always cloning it, depends on what you are doing.
It should be safe as long as cloning for divergent paths happens
before the mutations that should not be shared. At scale the savings
go to zero, so cloning is likely the better choice.

```txt
template | t1 | ident | t2 | t3 | serialize
              | clone | t3 | t2 | serialize
```

Given enough space and time, cloning, deep or shallow, is always safe to use
for the beginning of divergent paths, because cloning never mutates the original
node and fresh clones never share anything by reference, including nodes up and
down the hierarchy, unless you choose otherwise.

While cloning does not preserve the original node type, unless it was `MuNode`
to begin with, the clone can be cast to match the original type (adding or
minus being a root, depending on whether you passed in a parent element or not.
For example, a `MuRootElement` clone with a parent can be cast to `MuElement` and
a `MuElement` clone without a parent can be cast to `MuRootElement`.
Assuming you introduce further types, e.g. for a node to be a sibling, similar
adjustments need to be considered. Given the same truthy parent, a clone would
be a sibling and so would be the original node. Given a different parent, that
would depend on the number of children that parent has.
