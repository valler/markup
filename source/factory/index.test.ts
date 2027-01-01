import { test } from "node:test";
import assert from "node:assert";
import * as mod from "./index.ts";
import type { MuRoot } from "../types/index.ts";

test("FactoryModule 6c8d660e-bf34-4b5f-8687-bbc348d1a819", () => {
  assert.deepStrictEqual(
    Object.keys(mod).sort(),
    ["Clone", "Comment", "Element", "Text", "VoidElement"],
  );
});

const { Element, VoidElement, Text, Clone, Comment } = mod;

test("Element a767e76f-065d-4cc4-9987-6582c167ea65", () => {
  const el = Element("p");
  assert.deepStrictEqual(el, {
    type: "element",
    tag: "p",
    attributes: {},
    dataset: {},
    aria: {},
    parent: null,
    nodes:  [],
  });
});

test("VoidElement cb949b6a-1cda-41ac-9d49-9325f5e76be6", () => {
  const el = VoidElement("br", { attributes: { class: "foo" } });
  assert.deepStrictEqual(el, {
    type: "element",
    tag: "br",
    attributes: { class: "foo" },
    dataset: {},
    aria: {},
    parent: null,
    nodes: null,
  });
});

test("VoidElementOnlyParent 9a8b7c6d-5e4f-3a2b-1c0d-ef9a8b7c6d5e", () => {
  const parent = Element("div");
  const el = VoidElement("br", { parent });
  assert.strictEqual(el.parent, parent);
  assert.deepStrictEqual(el.attributes, {});
  assert.deepStrictEqual(el.dataset, {});
});

test("ElementShorthand 7371d9e4-cd70-48f2-90e6-1f9034f297c0", () => {
  const txt = Text("text") as MuRoot;
  const el = Element("div", [txt]);
  assert.deepStrictEqual(el, {
    type: "element",
    tag: "div",
    attributes: {},
    dataset: {},
    aria: {},
    parent: null,
    nodes: [txt],
  });
});


test("ElementDataset c2b1f8c9-3bad-43bc-966b-d7e6ac65915d", () => {
  const el = Element("div", { dataset: { foo: "bar" } }, []);
  assert.deepStrictEqual(el, {
    type: "element",
    tag: "div",
    attributes: {},
    dataset: { foo: "bar" },
    aria: {},
    parent: null,
    nodes: [],
  });
});

test("ElementNestedParentLink b5f6c8d7-9e4a-4c2d-8f36-3a8b9c0d1e2f", () => {
  const child = Element("p") as MuRoot;
  const parent = Element("div", [child]);
  assert.strictEqual(child.parent, parent);
  assert.strictEqual(parent.parent, null);
});

test("CloneText 1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d", () => {
  const txt = Text("hello") as MuRoot;
  const cloned = Clone(txt);
  assert.notStrictEqual(cloned, txt);
  assert.deepStrictEqual(cloned, txt);
});

test("CloneComment 2b3c4d5e-6f7a-8b9c-0d1e-2f3a4b5c6d7e", () => {
  const comment = Comment("note") as MuRoot;
  const cloned = Clone(comment);
  assert.notStrictEqual(cloned, comment);
  assert.deepStrictEqual(cloned, comment);
});

test("CloneElement 3c4d5e6f-7a8b-9c0d-1e2f-3a4b5c6d7e8f", () => {
  const child = Element("p", [Text("child") as MuRoot]) as MuRoot;
  const el = Element("div", { attributes: { id: "a" } }, [child]);
  const cloned = Clone(el, true) as any;

  assert.notStrictEqual(cloned, el);
  assert.deepStrictEqual(cloned, el);
});

test("CloneEmptyNodes f8e7d6c5-b4a3-9210-8765-43210fedcba9", () => {
  const el = Element("div", []);
  const cloned = Clone(el, false) as any;
  assert.deepStrictEqual(cloned.nodes, []);
});
