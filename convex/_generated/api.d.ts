/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as chat from "../chat.js";
import type * as draw from "../draw.js";
import type * as exclusions from "../exclusions.js";
import type * as groups from "../groups.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_draw from "../lib/draw.js";
import type * as lib_ideaIcons from "../lib/ideaIcons.js";
import type * as lib_match from "../lib/match.js";
import type * as users from "../users.js";
import type * as wishlist from "../wishlist.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  chat: typeof chat;
  draw: typeof draw;
  exclusions: typeof exclusions;
  groups: typeof groups;
  "lib/auth": typeof lib_auth;
  "lib/draw": typeof lib_draw;
  "lib/ideaIcons": typeof lib_ideaIcons;
  "lib/match": typeof lib_match;
  users: typeof users;
  wishlist: typeof wishlist;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
