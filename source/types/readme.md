# Types

These types describe the interfaces used in the markup package.

Some of the types exported represent states of elements and are therefore
not timeless. The modules in this package make use of these state representing
types, to narrow down interfaces to be more safe to use and to achieve runtime
efficiency. If you plan on developing your own mutations, you have to take care
of typing yourself. The same is true for instantiation, as explained in the docs
for factories.

Narrowing these types for runtime efficiency requires explicit casts when you
know an invariant holds; when in doubt, prefer runtime checks over casts.

Notable types are:

`MuNode` is the most general union, not a primitive base interface.

`MuRoot` is an orphan node, that is a `MuNode` without a parent. So when you're
manipulating the topology of a tree, either you have to take care of choosing
the right types for that manipulation, or you have to default to `MuNode`.

`MuElement` is the base interface for more special element interfaces.

`MuVoidElement` is an element with nullish child nodes. This is not the same as
an empty element or HTML void elements. It is in principle possible to mutate
from nullish to an array and back. In these cases you should change the type. If
you can't guarantee type safety for branches which might assume this type to
stay constant, you should instantiate a new node instead.

`MuParent` is an element with a `nodes` array and the same guidelines for
instantiation and mutation as for `MuVoidElement` apply.

Other node types or interfaces typically are more narrow variations of the
mentioned ones.

The `BinderData` and `BinderDataUnion` are specific for template data binding.
They describe what kind of data can be fed for template binding.
