# Binder

- [Intro](#intro)
- [Data Binding API](#data-binding-api)
- [Binding Directives](#binding-directives)
- [Boilerplate Tactics](#boilerplate-tactics)

## Intro

Data binding is simple, deterministic and powerful.

The `Binder` and `Bind` functions should be preferred over `Clone` for
declarative templating solutions. These functions are essentially `Clone` with
data binding logic built in. This saves wasting objects compared to when
they would be overridden on a fresh clone, and with the binding logic as part
of the function it also saves on repeating transform calls after cloning.

For the beginning we stick to the comparison with cloning. A template
without any binding directives will simply be deep cloned, regardless of
what data you feed it; it should be ignored and the result should be equivalent
to a structured clone of the parsed template.

```html
<!doctype html>
<!-- This fragment contains no binding directives -->
<p>Hello World!</p>
```

Binding is designed to continue a pipeline after template parsing.
Because the template parser returns fragments, binding takes fragments
as targets, along with data as the source to bind at the target to produce
the binding result, which is a bound fragment. The details are covered in the
sections about the API.

```ts
import { Markup } from "@valler/markup/parser";
import { Bind } from "@valler/markup/binder";
import text from "./index.html";
import data from "./example.json" with { type: "json" };

const template = Markup(text);
const bound = Bind(template, data);
```

The given example is here to give you an impression of a binding directive
before diving into the details on how to use them.

```html
<p data-bind-cond="menu">
  <!-- your content here -->
</p>
```

Because it uses HTML custom attributes and we used ASCII for this example,
the following one is equivalent to the previous, mentioned here for completeness.

```html
<p data-bindCond="menu">
  <!-- your content here -->
</p>
```

The binder walks the tree in DOM order and binding directives have
precedence rules with predictable results. These will be explained after the
individual directives, so you know what directives do and should therefore be
able to understand why that order of evaluation makes sense.

Directives are written with a prefix to prevent naming collisions with your
potential other custom attributes. The default prefix is `bind`.

The key of a directive, that is the attribute value, corresponds to a key in
the data passed in to be bound. Some directives may expect a certain syntax,
which is explained in the respective sections.

```html
<p data-bind-item="name:base.next.target"></p>
```

The remaining examples in this section come along with example data.
The details are explained later in the sections about the API and directives.

```html
<!doctype html>
<!-- This fragment contains binding directives -->
<p
  data-bind-cond="greetingCond"
  data-bind-spot="greetingSlot"
  data-bind-slot="greetingText"
>Hello World!</p>
```

```json
{
  greetingCond: true,
  greetingSlot: null,
  greetingText: "Hi!"
}
```

An alternative to show the flexibility of directives in template design.

```html
<!-- This fragment contains binding directives -->
<p
  data-bind-item="greeting"
  data-bind-cond="greeting.enabled"
  data-bind-spot="greeting.element"
  data-bind-slot="greeting.content"
>Hello World!</p>
```

```json
{
  content: {
    greeting: {
      enabled: true,
      element: null,
      content: "Hi!"
    }
  }
}
```

## Data Binding API

The `Bind` factory is used similar to `Clone`, except that it is always deep
and therefore lacks a parameter for deep or shallow binding. All nodes with or
without binding directives are cloned efficiently in such a way that nested
content and the elements holding it don't have to be instantiated more than
once per bind call. This is why you should prefer it over simple post
processing of deep clones or structured clones. The ability to use pure
static markup without any additional data binding directives is a fundamental
feature of the binding engine. The typical use case however is the other, as
shown in the following example.

```ts
const bound = Bind(template, { greeting: "Hello World!", button, menu });
```

A binder never consumes an element more than once per call. Otherwise the
API and declarative syntax in the markup would need additional control
flow features to break out of loops or recursive calls. The templating
features are not designed to be a programming language. Keep logic in template
functions or controllers instead.

You can pass in nodes as data. In this case the nodes will not be
reevaluated, but directly composed into the template. In case the nodes you
pass as data are templates themselves, you should bind them before passing
them in, to be efficient.

The binding engine is powerful enough to allow for multipass binding.
This means you could bind template data after composition in follow up calls.
As a rule of thumb, you should avoid this, because it is always less efficient
than composition of prebound templates.

- [Data Binding Prefix](#data-binding-prefix)
- [Default Data Binding](#default-data-binding)
- [Boolean Data Binding](#boolean-data-binding)
- [String Data Binding](#string-data-binding)
- [Removal and Emptying](#removal-and-emptying)
- [Object Data Binding](#object-data-binding)
- [Array Data Binding](#array-data-binding)
- [Bound Template Adoption](#bound-template-adoption)

### Data Binding Prefix

The prefix is essential to avoid collisions with other custom attributes.
The template engine is designed to work on pure HTML without workarounds
involving comment or instruction nodes or standard elements and attributes.
Custom attributes with a conventional prefix are the only remaining option
capable of targeting every node of a template without having a significant
effect on the template before binding.

The default prefix used by `Binder` is `"bind"`. Pass `""` if you want to
create a `Bind` without a prefix.

The `Bind` function is just `Binder()` using the default `bind` prefix.

In case you need a custom prefix, use the `Binder` to create a custom `Bind`
which works with the prefix you pass it.

Dashes in the prefix are handled just like for datasets, so ASCII
kebab case `my-prefix` is treated like camel case `myPrefix`.

```ts
const MyBind = Binder("myBind");
```

### Default Data Binding

Undefined and empty directives will fallback to the template content, as
declared, and ignore the data. Passing data to undefined or disabled
directives is technically pure overhead but may be useful, for example
in development, or when pipeline simplicity wins against some other
performance metric.

For enabled directives a data lookup which resolves to `null` or `undefined`
is interpreted as an intentional signal to use the predefined default template
content. So you can fallback to defaults at bind time for every indivdual bind
call and directive, without having to statically and globally disable
directives in the template file.

The following example shows a disabled directive, and an enabled directive
that will behave like the disabled directive if you pass `null` as data.

```html
<p data-bind-slot="">Hello World!</p>
<p data-bind-slot="text">Hello World!</p>
```

```json
{ text: null }
```

Defaults and check offs are deep. The following examples show the markup
before and after binding with no data. You should notice that nothing
changes, except for disabling directives.

```ts
// three nested conditionals targeting `a`, `b` and `c` in the data.
const template = Markup(`
<div class="a" data-bind-cond="a">
  <div class="b" data-bind-cond="b">
    <div class="c" data-bind-cond="c">
      Text
    </div>
  </div>
</div>
`).trim();
const html = Frag(Bind(template, null));
```

```html
<!-- the result after serialization -->
<div class="a" data-bind-cond="">
  <div class="b" data-bind-cond="">
    <div class="c" data-bind-cond="">
      Text
    </div>
  </div>
</div>
```

### Boolean Data Binding

Booleans are used to explicitly remove content targeted by directives.
This makes it possible to easily handle HTML boolean attributes, and in
general it is the simplest solution to allow for data driven removal of
template defaults. For example `false` works on every attribute and will
remove it, just like setting a `spot`, `swap` or `slot` to `false` will
remove the default nodes of the respective directive. Note that `slot`
directives target a containers content, and therefore only its content
will be removed. There are several options available to remove a container.
The most direct approach is by using the `swap` directive. The most explicit
solution for element removal would be the `cond` directive. It exists for
exactly this purpose, so you don't have to create obscure DOM shapes and don't
have to risk running into unexpected side effects to achieve element removal.
An example for where removal is not effective at all would be the `wrap`
directive; it is non-destructive.

```ts
// explicit rendering condition
const template = Markup(`<p
  data-bind-cond="keep"
  data-bind-slot="text"
>Text</p>`);
const bound = Bind(template, { keep: false });
```

```ts
// implicit rendering condition
const template = Markup(`<p
  data-bind-spot="element"
  data-bind-slot="text"
>Text</p>`);
const bound = Bind(template, { element: false });
```

```ts
// removal of all targeted attributes
const template = Markup(`<a
  data-bind-attr="attributes"
  href="#"
  lang="en"
>Text</a>`);
const bound = Bind(template, { attributes: false });
```

```ts
// removal of individual attributes
const template = Markup(`<a
  data-bind-attr="attributes"
  href="#"
  lang="en"
>Text</a>`);
const bound = Bind(template, { attributes: { lang: false } });
```

### String Data Binding

You can pass in strings where content and attribute values are expected.
The binder knows when to create text nodes or attribute values without you
having to worry about it as long as the data and template fit together.
The empty string on attributes is treated like any other string, and for nodes
it does not create a node at all. So it is one of the possibilities to remove
default nodes, as well as from targeted attribute values, but note that for
the latter, an attribute will be set if it wasn't already defined in the
template.

```ts
const bound = Bind(template, { title: "Hello World!" });
```

### Removal and Emptying

This is about booleans and the empty string. And the text block
should help illustrate the approach taken here.

```txt
deletion | emptying | filling
false    | true     |
         | ""       | "text"
```

Booleans and strings work to together in a way that can be described by
interpreting and generalizing their syntax and actual semantics to a concept
that should be useful for other things as well.

Syntactically, on attributes, the connection between booleans and strings
can be seen in that the empty string represents the absence of a value for
some attributes, while representing a truthy value on others.

The boolean `false` on the other hand has no string representation.
Boolean attributes are simply not present when serialized.

Carrying this over to template targets in general, as maybe mentioned
elsewhere already, the boolean `false` represents the removal of template
content and the boolean `true` is represented by the empty string.
So `false` disables or removes certain features and `true` makes them
"empty", which for content is effectively the same as removal, yet it is
consistent. The boolean `true` simply does not hold enough information,
none at all to be precise, to fill in any content. Literal serialization
of code into documents that may contain arbitrary natural language is
certainly something this engine will not default to.

Whether or not the implementation actually creates empty strings or text
nodes under the hood or not, is not relevant here. The important part is
the model to keep in your head when thinking about the effects produced
by the incoming data.

So rather than enforcing some ideal and fighting real world markup, this
engine takes the approach of embracing it and went with finding a suitable
description of why it behaves in this way, intentionally.

### Object Data Binding

These are POJOs you can nest as usual. They may contain nodes to be composed
with the target template, besides content and attribute values.

```ts
const data = {
  title: "Greeting",
  backLink: false,
  greeting: "Hello World!",
  link: { href: "next", text: "Checkout" },
}

const bound = Bind(template, data);
```

These objects can contain nodes to be composed via several of the available
directives, for example from other already bound templates, Whether to pass
plain data or elements, depends on which directives the template declares.

```ts
const data = {
  title: "Greeting",
  backLink: false,
  greeting: "Hello World!",
  link: ExampleLinkTemplate({ href: "next", text: "Checkout" }),
}

const bound = Bind(template, data);
```

Nodes passed as data are not cloned, because all data is fed under the
assumption to be consumed once. There are plenty of reasons for when you need
a clone or not, and that decision is up to you. When you don't need it, don't
do it. This way the binder allows for both and stays efficient. The following
example shows how simple instantiation of a cached binding may be.

```ts
const link = ExampleTemplateLink({ href: "next", text: "Checkout" });
const one = Bind(template, { title: "One", link: Clone(link, deep) });
const two = Bind(template, { title: "Two", link: Clone(link, deep) });
```

And because nodes are just plain objects, you could also cache the entire
payload and use standard structured cloning on it.

### Array Data Binding

Arrays can be passed for different directives. The `slot` directive treats
arrays of nodes as the content to be inserted, while `spot` uses them for
instantiation of each entry for the spot to be replaced. These are
examples for when the higher level interpretation of this data is the
representation of a document fragment. The following example shows one
fragment to be put on the `spot`.

```ts
const template = Markup(`<a href="#" data-bind-spot="links">Link</a>`);
const bound = Bind(template, { links: [one, two, three] });
```

The `wrap`, `swap` and `spot` directive bind each array entry individually,
which allows you to insert a series of varying containers or nodes in general.

The other option is for arrays to contain data points to be mapped.
Here it is the `each` directive which enables advanced usage.
In this case the array entries are data of the same general type as
the root, so it can contain objects and primitives like strings,
depending on what you want to achieve. The binder will map with the
data points as individual scopes for the other directives applied on
the element and its content.

```ts
const template = Markup(`<a
  href="#"
  data-bind-each="link"
  data-bind-attr="href"
  data-bind-slot="text"
>Text</a>`);

const data = {
  link: [
    { href: "one", text: "One" },
    { href: "two", text: "Two" },
    { href: "three", text: "Three" },
  ],
};

const bound = Bind(template, data);
```

For directives which are able to work on arrays it is in general the case that
the empty array `[]` is semantically equivalent to the boolean `false` value.
The following plain text example illustrates why this follows from the
fallback logic and interpretation of boolean `false` directive values.

```txt
[one, false, two] equals [one, two]

and

[one, null, two]
  does not equal [one, two]
  but [one, default, two]
```

In conclusion empty arrays remove targeted template parts, where these exist,
and have no effect where they don't.

### Bound Template Adoption

You have the option to pass a parent element for binding.
The bound template content will be appended, respectively pushed.

```ts
const nodes = parent.nodes;
const bound = Bind(template, data, parent);
parent.nodes === bound; // true
parent.nodes === nodes; // true
bound.parent === parent; // true
```

## Binding Directives

These are the available directives. There are no other directives and there is
no extension or plugin mechanism available. Keep templates simple and all logic
regarding data transformation in your template functions or controllers, where
it belongs.

- [The `each` Directive](#the-each-directive)
- [The `item` Directive](#the-item-directive)
- [The `cond` Directive](#the-cond-directive)
- [The `wrap` Directive](#the-wrap-directive)
- [The `spot` Directive](#the-spot-directive)
- [The `swap` Directive](#the-swap-directive)
- [The `slot` Directive](#the-slot-directive)
- [The `attr` Directive](#the-attr-directive)
- [The `aria` Directive](#the-aria-directive)
- [The `data` Directive](#the-data-directive)
- [The `prop` Directive](#the-prop-directive)
- [The `mode` Directive](#the-mode-directive)
- [Directive Precedence Rules](#directive-precedence-rules)
- [Special Bind Keys](#special-bind-keys)

### The `each` Directive

The `each` directives creates multiple instances of the same target
element with varying data to be bound. The classic example is for
creating lists, but of course it can be used with any element.

```html
<ul>
  <li data-bind-each="item:data.array" data-bind-slot="item.content">Text</li>
</ul>
```

```json
{
  data: {
    array: [
      { content: "one" },
      { content: "two" },
      { content: "three" }
    ]
  }
}
```

The shorthand syntax implies the target's name.

```html
<!-- these two are equivalent -->
<p data-bind-each="some.next.target"></p>
<p data-bind-each="target:some.next.target"></p>
```

### The `item` Directive

The `item` directive is used to create identifiers for deeply nested data.
It doesn't transform the DOM at all, it just makes it more efficient in some
cases. The syntax is the same as for the `each` directive. While the `each`
directive requires a special form to achieve identification of scope
without explicit indices, the `item` directive just decouples this feature
from mapping over data points.

```html
<div data-bind-item="foo:some.next.target" data-bind-attr="foo.props">
  <p data-bind-slot="foo.text">Text</p>
</div>
```

This feature exists to allow for binding complex data structures, so you don't
have to flatten the data for binding. It is not designed for restructuring
data. For example, you can't define multiple identifiers to collect data
from different branches of the data into the current scope. Such organizational
aspects belong into controllers and schema design. The primary reasons to use
the `item` directive is syntax sugar to reduce downstream dot notation.

The example shows how the data for `item` and `each` differ.

```html
<div data-bind-item="some.foo">
  <p data-bind-slot="foo.text">Text</p>
</div>
<div data-bind-each="some.bar">
  <p data-bind-slot="bar.text">Text</p>
</div>
```

```json
{
  some: {
    foo: { text: "Hello World!" },
    bar: [{ text: "One" }, { text: "Two" }, { text: "Three" }]
  }
}
```

### The `cond` Directive

The `cond` directive allows you to remove an element from the DOM.

To remove an element, you set the value for the directive to `false`.
Every other value will keep the element in place.

The following blocks show a template data combination to remove the element.

```html
<p data-bind-cond="example">Hello World!</p>
```

```json
{ "example": false }
```

The `cond` directive, like all other directives, is in principle "undoable"
by storing the info about its former presence somewhere in the template.
This is just mentioned for your info and no particular convention on how to
achieve this will be recommended here because it's simply out of scope for
what is needed to achieve data binding.

The following example shows that binding happens only once by disabling the
directive after it has been applied. Disabling works by removing the bind key,
that is the attribute value. This keeps the elements shape unmodified.
Checking off bindings happens for all directives, it is just easy to show on
those directives which don't remove the original element from the DOM.

```html
<!-- before binding -->
<p data-bind-cond="example">Hello World!</p>
```

```html
<!-- after binding -->
<p data-bind-cond="">Hello World!</p>
```

### The `wrap` Directive

The `wrap` directive enables you to wrap a template element with a container
passed in as data.

Nodes passed as data which are not containers will be prepended.
Think of this as data which is missing a closing tag, so there is nothing
left for wrapping after the template element.

Given a fragment, that is an array of nodes, will target the template
element to be wrapped with each toplevel node in the fragment individually.
In the simplest case this creates identical copies, but it can be used for
varying containers. This is not the same as using the `each` directive.

The targeted element itself behaves just as usual when it comes to binding.
This means, directives with higher precedence will already have been applied
before this directive takes effect and directives with lower precedence will
be applied for all instances of the targeted template after wrapping has
been applied.

```html
<!-- before binding -->
<q data-bind-wrap="wrapper">Hello World!</q>
```

```html
<!-- the wrapper to use -->
<p></p>
```

```html
<!-- after binding -->
<p><q data-bind-wrap="">Hello World!</q></p>
```

### The `spot` Directive

The `spot` directive is a placeholder for arbitrary content, from text to
fragments. If you don't pass one or more nodes as a replacement, it will
stay in the DOM and other directives present on the same element will be
evaluated as usual in case no replacement happens. To remove a spot from the
DOM, you can pass the empty string `""` as the replacement. Strings are
usually converted to text nodes, but empty strings represent no content and
so the engine skips the creation of a text node with the empty string as its
data. This is consistent with how the parser treats empty strings. The only
way to get empty text nodes into the DOM via data binding, is by explicit
construction, instead of passing raw strings as data. An alternative for
element removal via the empty string is the `false` boolean value.

```html
<div data-bind-spot="orange">Preview or fallback content.</div>
```

### The `swap` Directive

The `swap` directive declares control over a container element.

It can remove and replace containers. This is in particular useful if
you want to declaratively disable scripts for static template previews
and enable them when it comes to binding.

```html
<!-- before -->
<template data-bind-swap="wrap">
  <script type="module" src="index.js"></script>
</template>
```

```json
{ wrap: false }
```

```html
<!-- after -->
<script type="module" src="index.js"></script>
```

When given a container, the template container will be replaced with
the given container.

If either the template container or its replacement don't have child nodes
defined, the bound result will not have children for the former, or will be
empty if only the latter is the case. This preserves void elements and
self closing tags.

The container including its content will be replaced, if given a string.

If given a fragment, that is an array of nodes, each given node will target
the container individually, which is useful for varying containers.
This is not the same as using the `each` directive.

The following example uses simple container replacement which shows
that the content is preserved. As usual, binding would descend into the
content, but showing this would require a more complex example.

```html
<!-- before -->
<p data-bind-swap="container">Text</p>
```

```html
<!-- after -->
<div>Text</div>
```

### The `slot` Directive

The `slot` directive allows you to insert arbitrary content into a container,
that is DOM nodes from text to fragments.

Like the `spot` directive, this directive automatically creates text nodes for
non-empty strings and will not create content for the empty string, and the
empty string is used to remove default slot content, like the `false` boolean.

The example shows how slot works.

```html
<!-- before binding -->
<p data-bind-slot="orange">Default content</p>
```

```html
<!-- after binding -->
<p data-bind-slot="">Juicy orange</p>
```

### The `attr` Directive

The `attr` directive binds attributes, excluding the dataset.

It should be fed with an object holding the attributes to be set, removed or
overwritten. The boolean `false` can be used to remove individual attributes,
or all normal attributes, not dataset attributes, when used on individual props
or instead of the attribute object.

```html
<img data-bind-attr="props" src="example.png" alt="" title="Example Image"/>
```

```json
{ props: { src: "picture.png", title: false } }
```

You can use any string as data to bind as an attribute value,
including the empty string. The latter is therefore a way to toggle boolean
attributes to `true`.

Removal of attributes is achieved by binding `false`. This is also the only
way to set a boolean attribute to `false` when using directives. Binding
to `true` will set the attribute value of any attribute to the empty string,
not just for boolean attributes.

### The `aria` Directive

The `aria` directive is like the `attr` directive but for aria attributes, that
are prefixed with `aria-` in markup.

```html
<!-- before binding -->
<p aria-label="" data-bind-aria="example"></p>
```

```html
<!-- after binding -->
<p aria-label="example label" data-bind-aria=""></p>
```

### The `data` Directive

The `data` directive is like the `attr` directive but for dataset attributes,
including all binding directives.

```html
<!-- before binding -->
<p data-bind-data="example" data-name="Alice"></p>
```

```html
<!-- after binding -->
<p data-bind-data="" data-name="Bob"></p>
```

Because directives are first checked off and then the effects are evaluated, it
is possible to reenable directives with arbitrary bindings within the same bind
call. This is in particular useful if you want the same data binding interface
on the client side without having to introduce separate namespaces for
servers and clients. It's up to you to choose if you want the complexity to
live in the template or in the data structure. In any case both approaches are
probably to be preferred over multipass binding of the same template.

As a special case of what was just described, the following example shows how
the `data` directive resets itself to a new value, so that a follow up bind
call would then target the other example attribute.

```html
<!-- before binding -->
<p data-bind-data="bindData" data-example="">Hello World!</p>
```

```html
<!-- after binding -->
<p data-bind-data="example" data-example="">Hello World!</p>
```

An important consequence of allowing for attribute binding in combination with
declaring bindings via dataset attributes is that the order of directives in
general matters. You should make sure that the given order of values passed in
for binding makes sense for your use case. Typically object iteration happens
in order of definition, but if you want to be explicit, the attribute binding
directives support arrays for custom ordering.

### The `prop` Directive

The `prop` directive enables you to bind individual properties of the current
scope to attributes, including aria or dataset attributes.

Targeting is achieved by mapping target keys to source keys, respectively props,
via dot path notation. Multiple pairs can be given by separating them with
semicolons. If you already know the `each` and `item` syntax, then it should be
clear that this practically the same syntax, but used for targeting attributes
instead of creating scopes with their identifiers. The same shorthands exist
on the statement level, so you can leave out the key to imply the name of the
target attribute from a matching source property name. You can use both variants
on the same directive for each statement, to keep the overall directive as
short or as explicit as you wish. The following examples should give you
an impression of how expressive the mappings can be. Some technical details
follow them to give you all the infos you need to work with this directive.

An example of the full explicit form with multiple attributes including
dataset attributes and the targeted attributes with default values.

```html
<img
  src="example.jpg"
  alt="Example Image"
  data-author="John"
  data-title="Untitled"
  data-bind-prop="
    src: a.path.to.src;
    alt: b.path.to.alt;
    data-author: c.path.to.author;
    data-title: d.path.to.title;
  "
/>
```

An example using shorthands where possible and changing nothing else.
Compared to the full explicit form you should be able to recognize that
a flat schema, complete data and defaults living in code, is more beneficial
to concise templates than syntactic sugar in the binding syntax.

```html
<img
  src="example.jpg"
  alt="Example Image"
  data-author="John"
  data-title="Untitled"
  data-bind-prop="
    a.path.to.src;
    b.path.to.alt;
    data-author: c.path.to.author;
    data-title: d.path.to.title;
  "
/>
```

An example of the shortest effective form possible, targeting a single
attribute where the desired default is not to set it, with the source data
sitting directly in root scope, matching the target attribute name.

```html
<p data-bind-prop="hidden">Text</p>
```

When targeting attributes, the target is the verbatim attribute name,
as written in the template; or as it should be, for attributes that are not
written but may be set via binding.

When targeting a dataset, the target starts with a `data-` prefix. The dash is
required as part of the prefix, to distinguish it from non-dataset attributes.
The name "data" alone is not sufficient as the prefix for targeting datasets.
Everything after the prefix in the target, as well as the corresponding
endpoint on the source will be normalized before matching and the first
normalized match wins.

When targeting aria attributes, the target starts with an `aria-` prefix.
The same rules as for dataset targeting apply, except that normalization here
means simply stripping the prefix and keeping the rest verbatim.

The shorthand can't be used on dataset or aria targets. The target key
requires the namespace prefix, but matching happens at the name level,
without taking the namespace into account.

### The `mode` Directive

The `mode` directive controls whether the binder emits an element and its
descendants. Unlike the other directives, its value is a keyword rather than
a data path:

- `skip`: sets emitting mode to off for this element and its descendants. The
  element itself is not emitted, text and comment nodes are ignored while
  emitting is off, and other directives on the element are skipped. The binder
  still descends into child elements with the same parent and output target.
- `pick`: sets emitting mode to on for this element and its descendants. The
  element is emitted into the current parent and output target and bound
  normally.

Because each element simply inherits or overrides the current emitting flag,
`skip` and `pick` can be nested freely in any combination. Multiple `pick`
elements inside a `skip` subtree are emitted in DOM order. A `pick` inside
another `pick` does not hoist elements to the root; it stays nested and emits
in place. Like other directives, `data-bind-mode` is cleared to `""` on
emitted elements.

```html
<!-- before binding -->
<html data-bind-mode="skip">
  <head><title>x</title></head>
  <body>
    <main data-bind-mode="pick">
      <p data-bind-slot="text">Default</p>
    </main>
  </body>
</html>
```

```html
<!-- after binding with { text: "Hi" } -->
<main data-bind-mode=""><p data-bind-slot="">Hi</p></main>
```

Empty or unrecognized values leave the inherited emitting mode unchanged.

### Directive Precedence Rules

The `mode` directive has the highest precedence, ahead of `each` and `item`.
When an element resolves to `skip`, either directly or inherited without a
`pick`, it is not emitted and all other directives on that element are
skipped. Traversal still descends into its child elements to look for `pick`.

The scoping directives `each` and `item` have the next-highest precedence,
ahead of the conditional directives. This ensures that the declared
identifiers are available for other directives on the same element.

Further more, the `each` and `item` directive are mutually exclusive.
When both are present on the same element, the `item` directive will
be ignored, giving the `each` directive higher precedence. Note, that
this is not a problem, because `each` is more powerful than `item`.

The `cond` directive has the next-highest precedence, because it
short circuits evaluation of content that would be removed in case it
evaluates to `false`.

Then follows the `wrap` directive, because wrapping does not affect downstream
tree order binding.

The `spot` directive takes precedence over the `swap` and `slot` directives.
This allows you to put them on the same element. The other way around
the `spot` would override an already bound `swap` or `slot`, but a `slot` could
never completely override a `spot` on the same element. Also, because spots
completely replace the template, there is no descending into template content,
and this order keeps that consistent. For content inserted via `spot` no other
directive will further transform the input elements.

```html
<p data-bind-spot="container" data-bind-slot="content">Fallback</p>
```

The `swap` directive has higher precedence than the `slot` directive.
One reason is DOM order. The directive affecting the container comes first.
If you want to transform the container and its content, use a `spot` instead,
or a `slot` in combination with attribute binding.

The `attr` and `aria` directives have lower precedence than the directives
mentioned so far. This way attribute binding is not wasted on elements that
would be replaced or removed by other directives.

The `data` directive has lower precedence than `attr` and `aria` to allow for
data binding after most other directives have been evaluated and therefore
disabled. This gives you the possibility to reenable directives in multipass
scenarios, where you have to feed a template with data over multiple calls, or
for handing them off to clients without multipass workflows.

The `prop` directive has lower precedence than the `attr`, `aria` and `data`
directives, as it provides specific control over individual attributes or
dataset properties, which should override bulk object bindings. This way
you can use all three of these attribute targeting directives on the same
element for optimal granularity and control without conflict.

### Special Bind Keys

The empty string `""` effectively disables a directive. This is useful during
development, when you may want to quickly disable a directive without changing
the shape of the parsed or constructed element.

These semantics are in particular important for the `cond` directive, because
here the empty string still means "disabled" and therefore the whole `cond`
won't be evaluated, which is not the same as evaluating it to `false`.
In this situation, the `cond` directive behaves like a boolean attribute,
that is, its presence with no key signifies `true`.

```html
<!-- The following will not be removed -->
<div data-bind-cond="">reachable</div>
```

### Dot Notation

Dot notation should feel familiar from other languages. The path starts
at an identifier in scope of the current directive and walks down its props.

```html
<p data-bind-slot="some.next.text">Text</p>
```

For one off usage, you can use it on any directive. For repeated usage it is
recommended to cache and shorten parsing and lookup of the path by using the
`item` directive.

```html
<div data-bind-item="example:some.next.data">
  <!-- content using `example` repeatedly -->
</div>
```

## Boilerplate Tactics

To deal with template boilerplate declaratively, use the `mode` directive. Put
`data-bind-mode="skip"` on surrounding boilerplate and `data-bind-mode="pick"`
on the root elements to extract.

For dynamic templates that you cache at module load time, call `Extract` once
after parsing. `Extract` honors only `mode`, clears `data-bind-mode` to `""` on
emitted elements, and leaves all other directives untouched for `Bind`.

```ts
import { Markup } from "@valler/markup/parser";
import { Bind, Extract } from "@valler/markup/binder";
import text from "./index.html" with { type: "text" };

const template = Extract(Markup(text));

type Data = Parameters<typeof Bind>[1];

export const Comp = (data: Data) => Bind(template, data);
```

You can also pass the raw parsed template directly to `Bind` without `Extract`,
or preprocess between template parsing and data binding if you prefer custom
load-time stripping.

The great benefit of using standard markup for templates is that you don't have
to adopt a new language to write templates, just well thought out conventions.
The downsides are the quirks of standards, because nothing is perfect.

The practical reality is, that without some amount of boilerplate, documents
won't render without quirks, and meta data defaults are opinionated to the
degree that most projects use their own normalization. You can't even declare
the language of a document without touching the root.

Next, components either have to be defined to an extent, that makes them
normalization agnostic, or the assumptions made for components leak into,
or collide with, others.

A template function, respectively module, therefore typically parses a template,
gets rid of things it won't need and then binds the data on the remaining parts
intended for use. As usual, the intermediary results before binding can be
cached at the top level, so the preprocess runs once on load.

Luckily, for well designed components this may be as simple as extracting the
content of some top level nodes, and document templates may not need
preprocessing beyond parsing at all.

```ts
import type { MuNode } from "@valler/markup/types";
import { Markup } from "@valler/markup/parser";
import { Bind } from "@valler/markup/binder";
import text from "./index.html" with { type: "text" };

const Template = (x: MuNode[]): MuNode[] => {
  // binding preprocess goes here
}

const template = Template(Markup(text));

type Data = Parameters<typeof Bind>[1];

export const Comp = (data: Data) => Bind(template, data);
```
