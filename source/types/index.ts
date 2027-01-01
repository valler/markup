export type Maybe<T = never> = T | null | undefined;

export interface MuText {
  type: "text";
  data: string;
  parent: Maybe<MuParent>;
}

export interface MuComment {
  type: "comment";
  data: string;
  parent: Maybe<MuParent>;
}

export type MuAttributes = Record<string, string>;
export type MuDataset = Record<string, string>;
export type MuAria = Record<string, string>;

export interface MuElement {
  type: "element";
  tag: string;
  attributes: MuAttributes;
  dataset: MuDataset;
  aria: MuAria;
  parent: Maybe<MuParent>;
  nodes: Maybe<MuNode[]>;
}

export interface MuVoidElement extends MuElement {
  nodes: Maybe;
}

export interface MuRootVoidElement extends MuVoidElement {
  parent: Maybe;
}

export interface MuParent extends MuElement {
  nodes: MuNode[];
}

export interface MuRootElement extends MuElement {
  parent: Maybe;
}

export interface MuRootParent extends MuRootElement {
  nodes: MuNode[];
}

export interface MuProps {
  attributes?: Maybe<MuAttributes>;
  dataset?: Maybe<MuDataset>;
  aria?: Maybe<MuAria>;
  parent?: Maybe<MuParent>;
}

export type MuNode = MuElement | MuComment | MuText;

export type MuRoot = MuNode & {
  parent: Maybe;
}

export type BinderDataUnion =
| object
| string
| boolean
| null
| undefined
;

export interface BinderData {
  [k: string]: BinderDataUnion;
}
