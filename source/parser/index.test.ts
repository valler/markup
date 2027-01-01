import { test } from "node:test";
import assert from "node:assert";
import * as mod from "./index.ts";
import type { MuRoot } from "../types/index.ts";
import { Text, Comment, Element, VoidElement } from "../factory/index.ts";

test("ParserModule 1c372049-74f6-46fd-8d50-48fa486ea46c", () => {
  assert.deepStrictEqual(Object.keys(mod), ["Markup"]);
});

const { Markup } = mod;

test("Text 8651fbbb-0eeb-4cd6-baba-cc2e59ce4243", () => {
  const result = Markup("hello world");
  assert.deepStrictEqual(result, [Text("hello world") as MuRoot]);
});

test("LiteralLessThan 733cb747-fd40-475c-b898-756a6c523e85", () => {
  const result = Markup("5 < 10");
  assert.deepStrictEqual(result, [Text("5 < 10")]);
});

test("DecodeEntities 76f9ff98-947d-4050-a5c6-1aca0fcd8ff5", () => {
  const result = Markup("hello &amp; world &lt;test&gt; &quot;quote&apos;");
  assert.deepStrictEqual(result, [Text(`hello & world <test> "quote'`)]);
});

test("ParseTag 03ceee36-5593-4473-b44a-de0ea4d1e4bf", () => {
  const result = Markup("<p>hello</p>");
  assert.deepStrictEqual(result, [Element("p", [Text("hello") as MuRoot])]);
});

test("ParseAttribute ff4a6708-de46-4c14-b9b7-6d0d36e333d0", () => {
  const result = Markup('<div id="main"></div>');
  assert.deepStrictEqual(result, [
    Element("div", { attributes: { id: "main" } })
  ]);
});

test("ParseDataset 42ce61fd-8e47-4230-a3e1-3c13d0284842", () => {
  const result = Markup('<div data-foo-bar="baz"></div>');
  assert.deepStrictEqual(result, [
    Element("div", { dataset: { fooBar: "baz" } })
  ]);
});

test("ParseAria 062bd73d-23e1-4e19-9452-20dc0540ca87", () => {
  const result = Markup('<div aria-label="foo"></div>');
  assert.deepStrictEqual(result, [
    Element("div", { aria: { label: "foo" } })
  ]);
});

test("Parse Attributes af1d07d4-85e9-4269-90cd-361ae3db470a", () => {
  const result = Markup('<div id="a" data-x="b" aria-label="c"></div>');
  assert.deepStrictEqual(result, [
    Element("div", {
      attributes: { id: "a" },
      dataset: { x: "b" },
      aria: { label: "c" },
    })
  ]);
});

test("ParseBooleanAttribute c1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c", () => {
  const result = Markup("<div hidden></div>");
  assert.deepStrictEqual(result, [
    Element("div", { attributes: { hidden: "" } })
  ]);
});

test("ParseSingleQuoteAttribute e2f3a4b5-c6d7-8e9f-0a1b-2c3d4e5f6a7b", () => {
  const result = Markup("<div class='foo'></div>");
  assert.deepStrictEqual(result, [
    Element("div", { attributes: { class: "foo" } })
  ]);
});

test("ParseUnquotedAttribute a3b4c5d6-e7f8-9a0b-1c2d-3e4f5a6b7c8d", () => {
  const result = Markup("<div class=bar></div>");
  assert.deepStrictEqual(result, [
    Element("div", { attributes: { class: "bar" } })
  ]);
});

test("DecodeUnknownEntity 6f7a8b9c-0d1e-2f3a-4b5c-6d7e8f9a0b1d", () => {
  const result = Markup("hello &amp; &unknown;");
  assert.deepStrictEqual(result, [Text("hello & &unknown;")]);
});

test("DecodeInvalidUnicodeEntity 8d9e0f1a-2b3c-4d5e-6f7a-8b9c0d1e2f3a", () => {
  const result = Markup("&#x110000;");
  assert.deepStrictEqual(result, [Text("&#x110000;")]);
});

test("ConsumeNullByte 1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d", () => {
  const result = Markup("a\u0000b");
  assert.deepStrictEqual(result, [Text("a\uFFFDb")]);
});

test("ConsumeNotWellFormed 4e5d6c7b-8a9f-0e1a-2b3c-4d5e6f7a8b9c", () => {
  const result = Markup("a\uD800b");
  assert.deepStrictEqual(result, [Text("a\uFFFD" + "b")]);
});

test("ConsumeNotWellFormedWithNullByte 7d6c5b4a-3f2e-1a0d-9c8b-7a6f5e4d3c2b", () => {
  const result = Markup("\u0000\uD800");
  assert.deepStrictEqual(result, [Text("\uFFFD\uFFFD")]);
});

test("ParseNestedElements 4a3b2c1d-5e6f-7a8b-9c0d-1e2f3a4b5c6d", () => {
  const result = Markup("<div><p>hello</p></div>");
  const div = result[0] as any;
  const p = div.nodes[0];
  assert.strictEqual(div.parent, null);
  assert.strictEqual(p.parent, div);
  assert.deepStrictEqual(result, [
    Element("div", [Element("p", [Text("hello") as MuRoot]) as MuRoot])
  ]);
});

test("ParseSiblings 8f7e6d5c-4b3a-2110-9876-543210fedcba", () => {
  const result = Markup("<span>one</span><span>two</span>");
  assert.deepStrictEqual(result, [
    Element("span", [Text("one") as MuRoot]),
    Element("span", [Text("two") as MuRoot]),
  ]);
});

test("ParseVoidElement f1e2d3c4-b5a6-9788-8765-43210fedcba9", () => {
  const result = Markup("<br/>");
  assert.deepStrictEqual(result, [VoidElement("br")]);
});

test("ParseMultipleDatasetHyphens 8a9b0c1d-2e3f-4a5b-6c7d-8e9f0a1b2c3d", () => {
  const result = Markup('<div data-foo-bar-baz="test"></div>');
  assert.deepStrictEqual(result, [
    Element("div", { dataset: { fooBarBaz: "test" } })
  ]);
});

test("ParseCamelCaseDataset 2b3c4d5e-6f7a-8b9c-0d1e-2f3a4b5c6d7e", () => {
  const result = Markup('<div data-camelCase="test"></div>');
  assert.deepStrictEqual(result, [
    Element("div", { dataset: { camelCase: "test" } })
  ]);
});

test("ParseComment 9f7b1234-1234-1234-1234-123456789abc", () => {
  const result = Markup("<!-- comment text -->");
  assert.deepStrictEqual(result, [Comment(" comment text ")]);
});

test("CommentSingleHyphen 5a4b3c2d-1e0f-9876-5432-10fedcba9876", () => {
  const result = Markup("<!-- foo - bar -->");
  assert.deepStrictEqual(result, [Comment(" foo - bar ")]);
});

test("IgnoreDoctype 7c8b9a0f-1e2d-3c4b-5a6f-7e8d9c0b1a2f", () => {
  const result = Markup("<!DOCTYPE html><div>content</div>");
  assert.deepStrictEqual(result, [Element("div", [Text("content") as MuRoot])]);
});

test("ParseInstructionToComment 3f4e5d6c-7b8a-9f0e-1a2b-3c4d5e6f7a8b", () => {
  const result = Markup("<?xml version=\"1.0\"?>");
  assert.deepStrictEqual(result, [Comment('?xml version="1.0"?')]);
});

test("DecodeDecimalEntity 9a8b7c6d-5e4f-3a2b-1c0d-ef9a8b7c6d5e", () => {
  const result = Markup("&#65;");
  assert.deepStrictEqual(result, [Text("A")]);
});

test("DecodeHexEntity 1b2c3d4e-5f6a-7b8c-9d0e-1f2a3b4c5d6e", () => {
  const result = Markup("&#x41;");
  assert.deepStrictEqual(result, [Text("A")]);
});

test("DecodeUndefinedEntity 6f7a8b9c-0d1e-2f3a-4b5c-6d7e8f9a0b1c", () => {
  const result = Markup("&undefined;");
  assert.deepStrictEqual(result, [Text("&undefined;")]);
});

test("ParserSlashNotGt 3c4d5e6f-7a8b-9c0d-1e2f-3a4b5c6d7e8f", () => {
  const result = Markup("<div / foo></div>");
  assert.deepStrictEqual(result, [Element("div", { attributes: { foo: "" } })]);
});

test("ParserLessThanEOF 4d5e6f7a-8b9c-0d1e-2f3a-4b5c6d7e8f9a", () => {
  const result = Markup("hello <");
  assert.deepStrictEqual(result, [Text("hello <")]);
});

test("UnclosedTag 7f8e9d0c-1b2a-3c4d-5e6f-7a8b9c0d1e2f", () => {
  const result = Markup("<div>");
  assert.deepStrictEqual(result, [Element("div", [])]);
});

test("ScriptElement 99a0d141-e23c-46d4-ac20-0d60275de1db", () => {
  const result = Markup("<script>//&lt;</script>");
  assert.deepStrictEqual(result, [Element("script", [Text("//&lt;") as MuRoot])]);
});

test("StyleElement 532657bf-f4c8-4d03-8236-acb7b6998cc3", () => {
  const result = Markup("<style>/*&lt;*/</style>");
  assert.deepStrictEqual(result, [Element("style", [Text("/*&lt;*/") as MuRoot])]);
});

test("TitleElement d120dd81-4d03-498d-b328-114f3a450b8e", () => {
  const result = Markup("<title><br/></title>");
  assert.deepStrictEqual(result, [Element("title", [Text("<br/>") as MuRoot])]);
});

test("TextareaElement 9b11973e-0049-423a-b315-14c7d6ef3a2f", () => {
  const result = Markup("<textarea><br/></textarea>");
  assert.deepStrictEqual(result, [Element("textarea", [Text("<br/>") as MuRoot])]);
});

test("IgnoreDeclaration 9a0b1c2d-3e4f-5a6b-7c8d-9e0f1a2b3c4d", () => {
  const result = Markup("<div><!DOCTYPE></div>");
  assert.deepStrictEqual(result, [
    Element("div", [])
  ]);
});

test("UnclosedScriptElement f66ec932-e261-4629-8583-8eb4c6e14311", () => {
  const result = Markup("<script>// trailing");
  assert.deepStrictEqual(result, [Element("script", [Text("// trailing") as MuRoot])]);
});

test("UnclosedStyleElement 78e45ad4-41a4-4ebb-bd42-32c7d27d7da6", () => {
  const result = Markup("<style>/* trailing");
  assert.deepStrictEqual(result, [Element("style", [Text("/* trailing") as MuRoot])]);
});

test("UnclosedTitleElement 07591d26-bc96-4d94-86f9-5857929d7415", () => {
  const result = Markup("<title>Hello &lt;world&gt;");
  assert.deepStrictEqual(result, [Element("title", [Text("Hello <world>") as MuRoot])]);
});

test("UnclosedTextareaElement 08420f36-156b-4d6e-8549-996c8992bb23", () => {
  const result = Markup("<textarea>Hello &lt;world&gt;");
  assert.deepStrictEqual(result, [Element("textarea", [Text("Hello <world>") as MuRoot])]);
});

test("UnclosedComment fadfa8fe-aa77-4eb4-b183-a8010559bd20", () => {
  const result = Markup("<!-- trailing");
  assert.deepStrictEqual(result, [Comment(" trailing")]);
});
