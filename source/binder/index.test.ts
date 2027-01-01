import { test } from "node:test";
import assert from "node:assert";
import * as mod from "./index.ts";
import { Bind, Binder, Extract } from "./index.ts";
import { Markup } from "../parser/index.ts";
import { Frag } from "../serializer/index.ts";
import { Text } from "../factory/index.ts";
import type { MuParent } from "../types/index.ts";

test("BindModule 6c8d660e-bf34-4b5f-8687-bbc348d1a819", () => {
  assert.deepStrictEqual(
    Object.keys(mod).sort(),
    ["Bind", "Binder", "Extract"],
  );
});

test("BindCustomPrefix a6b7c8d9-0e1f-2a3b-4c5d-6e7f8a9b0c1d", () => {
  const Bind = Binder("custom");
  const template = Markup('<div data-custom-spot="name">fallback</div>');
  const result = Frag(Bind(template, { name: "Custom Prefix" }));
  assert.strictEqual(result, "Custom Prefix");
});

test("BindEmptyPrefix f1e2d3c4-b5a6-7890-1234-56789abcdef0", () => {
  const Bind = Binder("");
  const template = Markup('<div data-spot="title">fallback</div>');
  const result = Frag(Bind(template, { title: "No Prefix" }));
  assert.strictEqual(result, "No Prefix");
});

test("BindKebabPrefix a0590050-0b10-4ec4-9976-5e2e1b1d91c8", () => {
  const Bind = Binder("foo-bar");
  const template = Markup('<div data-foo-bar-spot="name">fallback</div>');
  const result = Frag(Bind(template, { name: "Hello World!" }));
  assert.strictEqual(result, "Hello World!");
});

test("BindTextTemplate e4481009-07fa-4963-b0eb-37df2bf9c3e6", () => {
  const template = Markup("Hello World!");
  const result = Frag(Bind(template, null));
  assert.strictEqual(result, "Hello World!");
});

test("BindNullish 5c6d7e8f-9a0b-1c2d-3e4f-5a6b7c8d9e0f", () => {
  const before = `<p data-bind-cond="a">
    <i data-bind-cond="b"></i>
  </p>`;
  const after = `<p data-bind-cond="">
    <i data-bind-cond=""></i>
  </p>`;
  const result = Frag(Bind(Markup(before), null));
  assert.strictEqual(result, after);
});

test("BindFalse 2a3b4c5d-6e7f-8a9b-0c1d-2e3f4a5b6c7d", () => {
  const template = Markup("<p></p>");
  const result = Frag(Bind(template, false));
  assert.strictEqual(result, "");
});

test("BindEmptyString 3a4b5c6d-7e8f-9a0b-1c2d-3e4f5a6b7c8d", () => {
  const template = Markup("<p></p>");
  const result = Frag(Bind(template, ""));
  assert.strictEqual(result, "");
});

test("BindString 116366c0-4ad1-4886-86ab-45c638a0185f", () => {
  const template = Markup("<p></p>");
  const result = Frag(Bind(template, "Hello World!"));
  assert.strictEqual(result, "Hello World!");
});

test("BindCondTrue 4f5e6d7c-8b9a-0f1e-2d3c-4b5a6f7e8d9c", () => {
  const template = Markup('<div data-bind-cond="show">content</div>');
  const result = Frag(Bind(template, { show: true }));
  assert.strictEqual(result, '<div data-bind-cond="">content</div>');
});

test("BindCondFalse 1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d", () => {
  const template = Markup('<div data-bind-cond="show">content</div>');
  const result = Frag(Bind(template, { show: false }));
  assert.strictEqual(result, "");
});

test("BindCondEmpty 3c4d5e6f-7a8b-9c0d-1e2f-3a4b5c6d7e8f", () => {
  const template = Markup('<div data-bind-cond="">reachable</div>');
  const result = Frag(Bind(template, {}));
  assert.strictEqual(result, '<div data-bind-cond="">reachable</div>');
});

test("BindSpotString 9f8e7d6c-5b4a-3210-fedc-ba9876543210", () => {
  const template = Markup('<div data-bind-spot="name">fallback</div>');
  const result = Frag(Bind(template, { name: "Hello World" }));
  assert.strictEqual(result, "Hello World");
});

test("BindSpotEmptyString e3f4a5b6-c7d8-9e0f-1a2b-3c4d5e6f7a8b", () => {
  const template = Markup('<div data-bind-spot="name">fallback</div>');
  const result = Frag(Bind(template, { name: "" }));
  assert.strictEqual(result, "");
});

test("BindSpotNull 5e6f7a8b-9c0d-1e2f-3a4b-5c6d7e8f9a0b", () => {
  const template = Markup('<div data-bind-spot="name">fallback</div>');
  const result = Frag(Bind(template, { name: null }));
  assert.strictEqual(result, '<div data-bind-spot="">fallback</div>');
});

test("BindSpotNode 637b9a70-b6d1-4e08-8de8-ec51c85acbbe", () => {
  const template = Markup('<div data-bind-spot="node">fallback</div>');
  const node = Markup("<p></p>")[0];
  const result = Frag(Bind(template, { node }));
  assert.strictEqual(result, "<p></p>");
})

test("BindSpotFrag 7c8b9a0f-1e2d-3c4b-5a6f-7e8d9c0b1a2f", () => {
  const template = Markup('<div data-bind-spot="nodes">fallback</div>');
  const nodes = Markup("<p></p><p></p>");
  const result = Frag(Bind(template, { nodes }));
  assert.strictEqual(result, "<p></p><p></p>");
});

test("BindSlot 8c9d0e1f-2a3b-4c5d-6e7f-8a9b0c1d2e3f", () => {
  const template = Markup('<p data-bind-slot="orange">Default content</p>');
  const result = Frag(Bind(template, { orange: "Juicy orange" }));
  assert.strictEqual(result, '<p data-bind-slot="">Juicy orange</p>');
});

test("BindSlotUndefined c1d2e3f4-5a6b-7c8d-9e0f-1a2b3c4d5e6f", () => {
  const template = Markup('<p data-bind-slot="foo">Default content</p>');
  const result = Frag(Bind(template, {}));
  assert.strictEqual(result, '<p data-bind-slot="">Default content</p>');
});

test("BindSlotNull 9c0d1e2f-3a4b-5c6d-7e8f-9a0b1c2d3e4f", () => {
  const template = Markup('<p data-bind-slot="orange">Default content</p>');
  const result = Frag(Bind(template, { orange: null }));
  assert.strictEqual(result, '<p data-bind-slot="">Default content</p>');
});

test("BindSlotEmptyString 5a6b7c8d-1e2f-3a4b-5c6d-7e8f9a0b1c2d", () => {
  const template = Markup('<p data-bind-slot="orange">Default content</p>');
  const result = Frag(Bind(template, { orange: "" }));
  assert.strictEqual(result, '<p data-bind-slot=""></p>');
});

test("BindSlotNode e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b", () => {
  const template = Markup('<p data-bind-slot="orange">Default content</p>');
  const result = Frag(Bind(template, { orange: Text("Single Node") }));
  assert.strictEqual(result, '<p data-bind-slot="">Single Node</p>');
});

test("BindSlotFrag 4a5b6c7d-8e9f-0a1b-2c3d-4e5f6a7b8c9d", () => {
  const template = Markup('<p data-bind-slot="orange">Default content</p>');
  const nodes = [Text("foo"), Text(" "), Text("bar")];
  const result = Frag(Bind(template, { orange: nodes }));
  assert.strictEqual(result, '<p data-bind-slot="">foo bar</p>');
});

test("BindSlotNullNodeVoid b1c2d3e4-f5a6-7890-1234-56789abcdef0", () => {
  const template = Markup('<img data-bind-slot="foo"/>');
  const result = Frag(Bind(template, { foo: null }));
  assert.strictEqual(result, '<img data-bind-slot=""/>');
});

test("BindSlotNullNodeParent c2d3e4f5-a6b7-8901-2345-6789abcdef01", () => {
  const template = Markup('<div data-bind-slot="foo"></div>');
  const result = Frag(Bind(template, { foo: null }));
  assert.strictEqual(result, '<div data-bind-slot=""></div>');
});

test("BindSlotNullNodeContent d3e4f5a6-b7c8-9012-3456-789abcdef012", () => {
  const template = Markup('<div data-bind-slot="foo">Text</div>');
  const result = Frag(Bind(template, { foo: null }));
  assert.strictEqual(result, '<div data-bind-slot="">Text</div>');
});

test("BindNoSlotVoidElement f4a5b6c7-d8e9-0f1a-2b3c-4d5e6f7a8b9c", () => {
  const template = Markup('<img src="foo.jpg" data-bind-slot=""/>');
  const result = Frag(Bind(template, {}));
  assert.strictEqual(result, '<img src="foo.jpg" data-bind-slot=""/>');
});

test("BindAttr 7e5227a4-33b9-431c-8363-d136d9a8f33d", () => {
  const template = Markup('<img src="old.png" data-bind-attr="foo"/>');
  const result = Frag(Bind(template, { foo: { src: "new.jpg" } }));
  assert.strictEqual(result, '<img src="new.jpg" data-bind-attr=""/>');
});

test("BindAttrTrue bde7faf8-dd56-40ac-bc86-d73be4421ff8", () => {
  const template = Markup('<img data-bind-attr="foo"/>');
  const result = Frag(Bind(template, { foo: { hidden: true } }));
  assert.strictEqual(result, '<img hidden="" data-bind-attr=""/>');
});

test("BindAttrFalse 4512c309-2d18-42a5-bfa2-17460cefff5c", () => {
  const template = Markup('<img hidden="" data-bind-attr="foo"/>');
  const result = Frag(Bind(template, { foo: { hidden: false } }));
  assert.strictEqual(result, '<img data-bind-attr=""/>');
});

test("RemoveAttributes 371d46fa-08a1-4398-a797-53e0189453c6", () => {
  const template = Markup('<a href="#" lang="en" data-bind-attr="x"></a>');
  const result = Frag(Bind(template, { x: false }));
  assert.strictEqual(result, '<a data-bind-attr=""></a>');
});

test("EmptyAttributes f71efc80-1ece-4d2a-a45d-ce3e66180d0f", () => {
  const template = Markup('<a href="#" lang="en" data-bind-attr="x"></a>');
  const result = Frag(Bind(template, { x: "" }));
  assert.strictEqual(result, '<a href="" lang="" data-bind-attr=""></a>');
});

test("SetAttributes 0517f68f-6b9d-4454-ac85-54529ade346c", () => {
  const template = Markup('<circle cx="0" cy="0" data-bind-attr="foo"/>');
  const result = Frag(Bind(template, { foo: "1" }));
  assert.strictEqual(result, '<circle cx="1" cy="1" data-bind-attr=""/>');
});

test("BindDataset e1bdc138-9ba2-4ee9-9b13-35184a7c2841", () => {
  const template = Markup('<img data-bind-data="foo"/>');
  const result = Frag(Bind(template, { foo: { bar: "baz" } }));
  assert.strictEqual(result, '<img data-bind-data="" data-bar="baz"/>');
});

test("BindAria f905b187-b983-4ee7-9337-2f939c1de850", () => {
  const template = Markup('<img data-bind-aria="foo"/>');
  const result = Frag(Bind(template, { foo: { label: "bar" } }));
  assert.strictEqual(result, '<img aria-label="bar" data-bind-aria=""/>');
});

test("BindArrayData 1e371488-28d1-4853-91f7-e8e47a04f89d", () => {
  const template = Markup('<p data-bind-spot="x"></p>');
  const result = Frag(Bind(template, [{ x: "a" }, { x: "b" }]));
  assert.strictEqual(result, "ab");
});

test("BindEach 01c0c1dc-2147-440e-8176-d6b37a33a41d", () => {
  const template = Markup(
    '<p data-bind-each="x:array" data-bind-slot="x.text"></p>'
  );
  const data = {
    array: [
      { text: "one" },
      { text: "two" },
      { text: "three" },
    ],
  }
  const after = [
    '<p data-bind-each="" data-bind-slot="">one</p>',
    '<p data-bind-each="" data-bind-slot="">two</p>',
    '<p data-bind-each="" data-bind-slot="">three</p>',
  ].join("");
  const result = Frag(Bind(template, data));
  assert.strictEqual(result, after);
});

test("BindEachNotItems c4b8d276-0da1-48eb-8e8a-91e08a733493", () => {
  const tpl = Markup('<img data-bind-each="x"/>');
  const act = Frag(Bind(tpl, { x: false }));
  const exp = '<img data-bind-each=""/>';
  assert.strictEqual(act, exp);
});

test("BindDeep", () => {
  const template = Markup('<p data-bind-slot="a.b.c"></p>');
  const result = Frag(Bind(template, { a: { b: { c: "ok" } } }));
  assert.strictEqual(result, '<p data-bind-slot="">ok</p>');
});

test("BindItem 251d1df1-dbb6-4bc0-a937-c9ac6d3ddb1f", () => {
  const template = Markup(
    '<p lang="en" data-bind-item="x:data" data-bind-attr="x"></p>'
  );
  const result = Frag(Bind(template, { data: { lang: "fr" } }));
  assert.strictEqual(result,
    '<p lang="fr" data-bind-item="" data-bind-attr=""></p>'
  );
});

test("BindItemDeep f8c74b46-5072-4084-acdc-2dd95c8f48ec", () => {
  const template = Markup(
    '<p lang="en" data-bind-item="a.b.c" data-bind-attr="c"></p>'
  );
  const result = Frag(Bind(template, { a: { b: { c: { lang: "fr" } } } }));
  assert.strictEqual(result,
    '<p lang="fr" data-bind-item="" data-bind-attr=""></p>'
  );
});

test("BindItemSpot b4596566-09ca-4dc6-982b-e788182c2bb5", () => {
  const template = Markup('<img data-bind-item="x: y" data-bind-spot="x"/>');
  const result = Frag(Bind(template, { y: Markup("ok") }));
  assert.strictEqual(result, "ok");
});

test("BindItemSlot 49e5f8be-c166-4797-ae1d-cf2b89d70085", () => {
  const template = Markup(
    '<p data-bind-item="foo: bar" data-bind-slot="foo"></p>'
  );
  const result = Frag(Bind(template, { bar: "baz" }));
  assert.strictEqual(result,
    '<p data-bind-item="" data-bind-slot="">baz</p>'
  );
});

test("DirectiveTooDeep cf392c2b-6419-453e-8a2d-942bec0d4da0", () => {
  const template = Markup('<p data-bind-cond="foo.bar.baz"></p>');
  const result = Frag(Bind(template, { foo: { bar: false } }));
  assert.strictEqual(result, '<p data-bind-cond=""></p>');
});

test("MountIntoParent 64c16731-0631-460a-807c-5f4e2a423c85", () => {
  const frag = Markup("<p></p>");
  Bind(Markup("Hello World!"), null, frag[0] as MuParent);
  const result = Frag(frag);
  assert.strictEqual(result, "<p>Hello World!</p>");
});

test("NestedBind ccbc5f27-786f-474d-8a02-3baa220d83d9", () => {
  const before = `<p data-bind-cond="a">
    <i data-bind-slot="b"></i>
  </p>`;
  const after = `<p data-bind-cond="">
    <i data-bind-slot="">Hello World!</i>
  </p>`;
  const result = Frag(Bind(Markup(before), { a: true, b: "Hello World!" }));
  assert.strictEqual(result, after);
});

test("BindPropAttr 6e777bd9-6180-4f06-b934-a2f740ec008a", () => {
  const tpl = Markup('<img src="" alt="" data-bind-prop="src; alt"/>');
  const act = Frag(Bind(tpl, { src: "example.jpg", alt: "example" }));
  const exp = '<img src="example.jpg" alt="example" data-bind-prop=""/>';
  assert.strictEqual(act, exp);
});

test("BindPropAria c0f545e7-0ccd-40d9-b89e-a0fcb9eb20b3", () => {
  const tpl = Markup('<img aria-label="" data-bind-prop="aria-label:foo"/>');
  const act = Frag(Bind(tpl, { foo: "bar" }));
  const exp = '<img aria-label="bar" data-bind-prop=""/>';
  assert.strictEqual(act, exp);
});

test("BindPropData 61d4fe22-71d3-4608-a52a-5cd18bc58752", () => {
  const tpl = Markup('<img data-foo="" data-bind-prop="data-foo:foo"/>');
  const act = Frag(Bind(tpl, { foo: "bar" }));
  const exp = '<img data-foo="bar" data-bind-prop=""/>';
  assert.strictEqual(act, exp);
});

test("BindPropDataDash 1c08a488-8cc0-4467-a89b-9bce05077bba", () => {
  const tpl = Markup('<img data-a-b="" data-bind-prop="data-a-b: c"/>');
  const act = Frag(Bind(tpl, { c: "ok" }));
  const exp = '<img data-a-b="ok" data-bind-prop=""/>';
  assert.strictEqual(act, exp);
});

test("BindPropCommonPath 4a98311b-eb3b-41c6-9b9c-5567c23c60ef", () => {
  const tpl = Markup('<img src="" alt="" data-bind-prop="img.src;img.alt"/>');
  const act = Frag(Bind(tpl, { img: { src: "foo.jpg", alt: "bar" } }));
  const exp = '<img src="foo.jpg" alt="bar" data-bind-prop=""/>';
  assert.strictEqual(act, exp);
});

test("BindPropNoScope 815b4aa4-0c66-4ca7-be05-8b881994e97b", () => {
  const tpl = Markup('<img data-bind-prop="foo"/>');
  const act = Frag(Bind(tpl, {}));
  const exp = '<img data-bind-prop=""/>';
  assert.strictEqual(act, exp);
});

test("BindSwapFalse a46c5969-fd86-4426-99d5-3c49f8f9defd", () => {
  const tpl = Markup('<a data-bind-swap="x">Text</a>');
  const act = Frag(Bind(tpl, { x: false }));
  const exp = "Text";
  assert.strictEqual(act, exp);
});

test("BindSwapText adb5d9d7-96a4-4463-9b5c-d6d79678115d", () => {
  const tpl = Markup('<a data-bind-swap="x"></a>');
  const act = Frag(Bind(tpl, { x: "ok" }));
  const exp = "ok";
  assert.strictEqual(act, exp);
});

test("BindSwapElement a9ddbb7c-4b5b-4082-9148-b953486bde52", () => {
  const tpl = Markup('<a data-bind-swap="x">Hello</a>');
  const act = Frag(Bind(tpl, { x: Markup('<p></p>')[0] }));
  const exp = '<p>Hello</p>';
  assert.strictEqual(act, exp);
});

test("BindSwapFrag dee99cbb-88fa-4311-8b0a-30da31b11748", () => {
  const tpl = Markup('<a data-bind-swap="x">Hello</a>');
  const act = Frag(Bind(tpl, { x: Markup('<p></p><q></q>') }));
  const exp = '<p>Hello</p><q>Hello</q>';
  assert.strictEqual(act, exp);
});

test("BindSwapVoid 2737e38c-6d26-420e-8ba8-f97981e9ae15", () => {
  const tpl = Markup('<a data-bind-swap="x"></a>');
  const act = Frag(Bind(tpl, { x: Markup('<img/>') }));
  const exp = '<img/>';
  assert.strictEqual(act, exp);
});

test("BindWrapElement 52aae4b9-270c-497b-af5e-b9791ee82d94", () => {
  const tpl = Markup('<img data-bind-wrap="x"/>');
  const act = Frag(Bind(tpl, { x: Markup('<p></p>')[0] }));
  const exp = '<p><img data-bind-wrap=""/></p>';
  assert.strictEqual(act, exp);
});

test("BindWrapFrag 99f56f41-ae08-4e5b-86e6-184537bb8e0a", () => {
  const tpl = Markup('<img data-bind-wrap="x"/>');
  const act = Frag(Bind(tpl, { x: Markup('<p></p><q></q>') }));
  const a = '<p><img data-bind-wrap=""/></p>';
  const b = '<q><img data-bind-wrap=""/></q>';
  const exp = a + b;
  assert.strictEqual(act, exp);
});

test("BindWrapVoid a3e1fb36-3d72-486b-a4e8-98b9df26375e", () => {
  const tpl = Markup('<img data-bind-wrap="x"/>');
  const act = Frag(Bind(tpl, { x: Markup('<img/>') }));
  const exp = '<img/><img data-bind-wrap=""/>';
  assert.strictEqual(act, exp);
});

test("BindWrapText 75fa5403-2c2e-4a9a-afdd-4040ee70f9bf", () => {
  const tpl = Markup('<img data-bind-wrap="x"/>');
  const act = Frag(Bind(tpl, { x: "Hello" }));
  const exp = 'Hello<img data-bind-wrap=""/>';
  assert.strictEqual(act, exp);
});

test("BindWrapFalse 77ed6ca3-7dc5-4c2e-99e4-947fd889d738", () => {
  const tpl = Markup('<img data-bind-wrap="x"/>');
  const act = Frag(Bind(tpl, { x: false }));
  const exp = '<img data-bind-wrap=""/>';
  assert.strictEqual(act, exp);
});

test("BindWrapNull 1de55cb9-1ae9-4f84-b1c5-707313bf2a82", () => {
  const tpl = Markup('<img data-bind-wrap="x"/>');
  const act = Frag(Bind(tpl, { x: null }));
  const exp = '<img data-bind-wrap=""/>';
  assert.strictEqual(act, exp);
});

test("BindModeSkipPick 661d1f2a-e3e0-415b-adf2-19609ad93250", () => {
  const tpl = Markup('<html data-bind-mode="skip"><head><title>x</title></head><body><main data-bind-mode="pick"><p data-bind-slot="text">Default</p></main></body></html>');
  const act = Frag(Bind(tpl, { text: "Hi" }));
  const exp = '<main data-bind-mode=""><p data-bind-slot="">Hi</p></main>';
  assert.strictEqual(act, exp);
});

test("BindModeMultiplePicks 270b8521-9c07-49e7-a87d-8a658916e757", () => {
  const tpl = Markup('<div data-bind-mode="skip"><span data-bind-mode="pick">A</span><p>ignored</p><em data-bind-mode="pick">B</em></div>');
  const act = Frag(Bind(tpl, null));
  const exp = '<span data-bind-mode="">A</span><em data-bind-mode="">B</em>';
  assert.strictEqual(act, exp);
});

test("BindModePickSkip f3e6872f-def9-4354-a991-0717f38fb3f6", () => {
  const tpl = Markup('<div data-bind-mode="pick"><header data-bind-mode="skip"><nav>nav</nav></header><section>Body</section></div>');
  const act = Frag(Bind(tpl, null));
  const exp = '<div data-bind-mode=""><section>Body</section></div>';
  assert.strictEqual(act, exp);
});

test("BindModeAlternating 25805b48-42ac-4356-8c75-950be744cbdc", () => {
  const tpl = Markup('<div data-bind-mode="skip">drop<span data-bind-mode="pick"><em data-bind-mode="skip">drop<b data-bind-mode="pick">X</b></em></span></div>');
  const act = Frag(Bind(tpl, null));
  const exp = '<span data-bind-mode=""><b data-bind-mode="">X</b></span>';
  assert.strictEqual(act, exp);
});

test("ExtractPreservesOtherDirectives 23f6e21a-1b2d-4c76-a9a1-1b287eabcce9", () => {
  const tpl = Markup('<html data-bind-mode="skip"><head><title>x</title></head><body><main data-bind-mode="pick"><p data-bind-slot="text">Default</p></main></body></html>');
  const extracted = Extract(tpl);
  assert.strictEqual(
    Frag(extracted),
    '<main data-bind-mode=""><p data-bind-slot="text">Default</p></main>'
  );
  assert.strictEqual(
    Frag(Bind(extracted, { text: "Hi" })),
    '<main data-bind-mode=""><p data-bind-slot="">Hi</p></main>'
  );
});

test("ExtractCustomPrefix e8f90759-51cb-4b38-8f2e-d74824b3824a", () => {
  const tpl = Markup('<div data-my-mode="skip"><span data-my-mode="pick">Ok</span></div>');
  const extracted = Extract(tpl, "my");
  assert.strictEqual(Frag(extracted), '<span data-my-mode="">Ok</span>');
});

test("ExtractNestedPickSkip 9cd7ec2f-8af7-47ac-9344-3866b0f4dbcf", () => {
  const tpl = Markup('<div data-bind-mode="pick"><header data-bind-mode="skip"><nav>nav</nav></header><section>Body</section></div>');
  const extracted = Extract(tpl);
  assert.strictEqual(
    Frag(extracted),
    '<div data-bind-mode=""><section>Body</section></div>'
  );
});
