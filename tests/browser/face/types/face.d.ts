/*
 * The types of a web face in tx, unchanged below this comment:
 * https://github.com/fx/tx/blob/6549964dee05ebb3f44ce48e753cf140b09a526d/plugins/web/types/face.d.ts
 *
 * MIT License
 *
 * Copyright (c) 2026 tx contributors
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

interface PluginInfo {
  readonly name: string;
  readonly marketplace: string;
  readonly description?: string;
  readonly entry: boolean;
}

interface FetchRequest {
  url: string;
  method?: string;
  headers?: Record<string, string>;
  body?: string | Uint8Array;
  stream?: boolean;
  origins?: readonly string[];
}

interface FetchResponse {
  readonly status: number;
  readonly headers: Readonly<Record<string, string>>;
  readonly bytes: Uint8Array;
  readonly text: string;
}

interface FetchChunk {
  readonly bytes: Uint8Array;
  readonly text: string;
}

interface FetchStream {
  readonly status: number;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: AsyncIterableIterator<FetchChunk>;
  readonly close: () => void;
}

interface Fetch {
  (request: FetchRequest & { stream: true }): Promise<FetchStream>;
  (request: FetchRequest & { stream?: false }): Promise<FetchResponse>;
  (request: FetchRequest): Promise<FetchResponse | FetchStream>;
}

interface Tx {
  readonly version: string;
  readonly clipboard: { readonly write: (text: string) => void };
  readonly browse: (url: string) => void;
  readonly storage: {
    readonly read: (key: string) => Promise<unknown>;
    readonly write: (key: string, value: unknown) => Promise<void>;
    readonly remove: (key: string) => Promise<void>;
    readonly list: (prefix?: string) => Promise<readonly string[]>;
  };
  readonly fetch: Fetch;
  readonly plugins: {
    readonly list: () => Promise<readonly PluginInfo[]>;
    readonly open: (name: string) => void;
  };
  readonly sleep: (ms: number) => Promise<void>;
}

declare const tx: Tx;

declare module "tx:web" {
  import type { ComponentType } from "react";

  export type Args = readonly string[];

  export interface Routed {
    readonly args: Args;
    readonly params: Readonly<Record<string, string>>;
  }

  export function href(args: Args, plugin?: string): string;

  export function navigate(args: Args, options?: { plugin?: string; replace?: boolean }): void;

  export function pages(
    routes: Readonly<Record<string, ComponentType<Routed>>>,
  ): ComponentType<{ readonly args: Args }>;

  export interface Watched {
    readonly body: AsyncIterable<unknown>;
    readonly close: () => void;
  }

  export interface Live<T> {
    readonly value: T | undefined;
    readonly error: unknown;
    readonly reload: () => void;
  }

  export function useLive<T>(
    source: { readonly load: () => Promise<T>; readonly watch?: () => Promise<Watched> },
    deps: readonly unknown[],
  ): Live<T>;

  export interface Plugin extends PluginInfo {
    readonly face: boolean;
  }

  export interface Command {
    readonly name: string;
    readonly run: () => void;
  }

  export function usePlugins(): readonly Plugin[];

  export function useCommands(commands: readonly Command[]): void;
}
