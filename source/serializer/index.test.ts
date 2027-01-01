import { test } from "node:test";
import assert from "node:assert";
import * as mod from "./index.ts";
import type { MuRoot } from "../types/index.ts";
import { Element, Comment } from "../factory/index.ts";
import { Markup } from "../parser/index.ts";

test("SerializerModule 3423298c-19fa-4f16-922d-5475680acdf7", () => {
  assert.deepStrictEqual(Object.keys(mod), ["Doc", "Frag", "Node"]);
});

const { Doc, Node } = mod;

test("DocFrag 9908bfe2-c057-4f89-b4a6-08fb94cc874e", () => {
  const parsed = Markup('<p></p>');
  const doc = Doc(parsed);
  assert.strictEqual(doc, `<!doctype html><p></p>`);
});

test("Doc afc5b770-de88-404c-9fdb-bba7ca7a639b", () => {
  const parsed = Markup('<p></p>');
  const doc = Doc(parsed[0] as MuRoot);
  assert.strictEqual(doc, `<!doctype html><p></p>`);
});

test("Node 30423bdf-195f-441b-976a-04309435ced0", () => {
  const parsed = Markup('<div class="test">hello</div>');
  const str = Node(parsed[0] as MuRoot);
  assert.strictEqual(str, `<div class="test">hello</div>`);
});

test("SelfClosing 28789b8e-03bf-4003-beba-ca00d1c36b49", () => {
  const parsed = Markup('<br/>');
  const str = Node(parsed[0] as MuRoot);
  assert.strictEqual(str, `<br/>`);
});

test("Nested f69ebc9e-419c-4b92-85d9-e24c5b1bef75", () => {
  const parsed = Markup('<p><br/></p>');
  const str = Node(parsed[0] as MuRoot);
  assert.strictEqual(str, `<p><br/></p>`);
});

test("DatasetLowerCase 9b533cbe-2c1a-42f6-8f36-b589ea9aca87", () => {
  const parsed = Markup('<div data-foo="bar"></div>');
  const str = Node(parsed[0] as MuRoot);
  assert.strictEqual(str, `<div data-foo="bar"></div>`);
});

test("DatasetCamelCase 3987fd29-30e2-4f37-813b-0014498525a0", () => {
  const parsed = Markup('<div data-foo-bar="baz"></div>');
  const str = Node(parsed[0] as MuRoot);
  assert.strictEqual(str, `<div data-foo-bar="baz"></div>`);
});

test("AriaPrefix 1a0a71eb-0b3f-4d8d-b9ec-64f64736da32", () => {
  const parsed = Markup('<div aria-label="foo"></div>');
  const str = Node(parsed[0] as MuRoot);
  assert.strictEqual(str, '<div aria-label="foo"></div>');
});

test("Attributes 71d76751-d6fd-4441-b9b4-8af4248411dc", () => {
  const parsed = Markup('<p id="main" class="container" data-foo="bar" data-baz-qux="quux"></p>');
  const str = Node(parsed[0] as MuRoot);
  assert.strictEqual(
    str,
    `<p id="main" class="container" data-foo="bar" data-baz-qux="quux"></p>`,
  );
});

test("Comment 5d6e7f8a-9b0c-1d2e-3f4a-5b6c7d8e9f0a", () => {
  const parsed = Markup('<!--test comment-->');
  const str = Node(parsed[0] as MuRoot);
  assert.strictEqual(str, `<!--test comment-->`);
});

test("CommentStartsWithDashGt 0a0804ab-8353-476c-8f98-6ee11cb5a97f", () => {
  const str = Node(Comment("->a"));
  assert.strictEqual(str, `<!-- ->a-->`);
});

test("CommentStartsWithGt 4e5d6c7b-8a9f-0e1a-2b3c-4d5e6f7a8b9c", () => {
  const str = Node(Comment(">foo"));
  assert.strictEqual(str, `<!-- >foo-->`);
});

test("ScriptTagRawText 9c0d1e2f-3a4b-5c6d-7e8f-9a0b1c2d3e4f", () => {
  const parsed = Markup('<script>/* <p>test</p> */</script>');
  const str = Node(parsed[0] as MuRoot);
  assert.strictEqual(str, '<script>/* <p>test</p> */</script>');
});

test("TitleText 8e9f0a1b-2c3d-4e5f-6a7b-8c9d0e1f2a3b", () => {
  const parsed = Markup('<title>hello</title>');
  const str = Node(parsed[0] as MuRoot);
  assert.strictEqual(str, '<title>hello</title>');
});

test("TitleWithElementNode 6c7d8e9f-0a1b-2c3d-4e5f-6a7b8c9d0e1f", () => {
  const el = Element("title", [Element("div") as MuRoot]);
  const str = Node(el);
  assert.strictEqual(str, '<title>&lt;div&gt;&lt;/div&gt;</title>');
});

test("TitleWithCommentNode 7d8e9f0a-1b2c-3d4e-5f6a-7b8c9d0e1f2a", () => {
  const el = Element("title", [Comment(" comment ") as MuRoot]);
  const str = Node(el);
  assert.strictEqual(str, '<title>&lt;!-- comment --&gt;</title>');
});

test("NestedTitleBufferNotCorrupted fa25a378-0b58-4930-9870-0a68ff371b5f", () => {
  const el = Element("title", [
    Element("title", [Element("span") as MuRoot]) as MuRoot,
  ]);
  assert.strictEqual(
    Node(el),
    "<title>&lt;title&gt;&amp;lt;span&amp;gt;&amp;lt;/span&amp;gt;&lt;/title&gt;</title>"
  );
});
