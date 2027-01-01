# Serializer

The serializer module exports functions to serialize individual nodes,
fragments and documents with a `<!doctype html>` declaration prepended
to the serialized tree.

Selfclosing elements (void or empty) are distinguished from normal
elements at serialization time by whether the child nodes of an element
are `null` (loosely "nullish"), or not. This is independent of any semantics
you wish to assign to this value before serialization.
