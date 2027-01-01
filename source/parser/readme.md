# Parser

Deliberately non-conforming: the parser does not implement any full markup
standard, and focuses on producing a minimal, consistent DOM that covers the
semantics of the target languages.

Non-validating: the parser will not error or warn about potential errors.
Given a string, the whole input is valid text by definition.

No optional tags.

No error correction of misnested tags: when a closing tag is detected,
the tag name is ignored. The topmost element on the parser's stack of
open elements is closed, if any, that is the latest open element.

No support for HTML void element syntax: void elements have to be self-closing.
All elements can be self-closing. The parser will not ignore the slash in the
opening tag of normal elements.

Minimal semantics beyond syntax:
The parser recognizes script and style elements (raw text elements), as well as
title and textarea elements (escapable raw text elements).
All other elements are parsed in the same way, including template elements.

Attributes are distinguished and grouped syntactically by prefix. These groups
are the custom dataset attributes starting with `data-`, the aria attributes
starting with `aria-`, and all others. Again, this is syntactic grouping, not
semantic. For example, the `role` attribute or other attributes that might be
associated with ARIA are not grouped into the aria attributes, and also there
is no further semantic distinction made for ARIA states and properties.

Fragment parsing only: The resulting DOM has no representation of documents.

The parser ignores doctypes and other declarations.
It also ignores whitespace before the first comment or content.

Instructions are interpreted as bogus comments.

Supported character references are `&quot;`, `&apos;` `&lt;`, `&gt;`, `&amp;`,
as well as decimal and hexadecimal notation like `&#x20;` and `&#32;`.
References decoded to controls make it into the DOM.

Where the parser consumes `NULL` or lone surrogates they are replaced by `FFFD`,
including decoded references, tag names, attribute names or values, and any
text content or data. The resulting chunk is NFC normalized. If for some
reason your raw text has to include these special characters or decomposed
forms, you have to encode it in the language used for that particular raw text
element.

Attributes may be written valueless, unquoted,
in single quotes or double quotes.

These features are by design. This way DOM strings have a consistent form.
Anything that requires lookup of element specific semantics beyond what is
needed for parsing syntax without benefit for the resulting DOM has been
abandoned for simplicity.
