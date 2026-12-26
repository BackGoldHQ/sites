/** One path or query parameter of an operation; a boolean is sent as `true` or `false`. */
interface ParamSpec {
    name: string;
    /**
     * What an MCP tool calls the parameter, where the agents Worker's naming
     * rules (its mcp/input-names.ts) do not name it well. The request and the
     * OpenAPI documents always use `name`.
     */
    as?: string;
    in: 'path' | 'query';
    required: boolean;
    type: 'string' | 'integer' | 'boolean';
    enum?: readonly string[];
    /**
     * Set on a string query parameter that holds several values in one
     * comma-separated string. An MCP tool takes it as an array (of `enum`'s
     * values, where that is set) and joins it; the request and the OpenAPI
     * documents keep the one string.
     */
    list?: true;
    min?: number;
    max?: number;
    /**
     * What the route uses when the parameter is left out. On a `required`
     * parameter it is what an MCP tool sends for a caller that leaves it out, so
     * the tool never requires it.
     */
    default?: number;
    /**
     * The time a string query parameter holds: a moment (`date-time`) or a
     * calendar day (`date`). The OpenAPI documents print it as the parameter's
     * format, a hint the route may not enforce; an MCP tool takes only that, and
     * sends a moment as `YYYY-MM-DDTHH:mm:ss.sssZ`.
     */
    format?: 'date-time' | 'date';
    /** Rendered as a $ref to the document's components.parameters entry of this name. */
    component?: string;
    description?: string;
    /** What an MCP tool says of the parameter instead of `description`, where that describes the request's own string (a `list`'s commas) or names another input as the request does. */
    toolDescription?: string;
}
/** One GET operation: its path under the API's prefix (`{name}` for a path parameter) and its MCP tool. */
interface ApiOperation {
    path: string;
    tool: string;
    summary: string;
    description?: string;
    params: readonly ParamSpec[];
}
/**
 * The header a sign-in token names its organization in, per request: at
 * /api/v1, the content reads and the MCP tools that dispatch to them.
 */
declare const ORG_HEADER = "X-BackGold-Org";
/**
 * The header a request names the site it reads in: for a sign-in, the site's
 * domain or id; for a first-party read, the site's id.
 */
declare const SITE_HEADER = "X-BackGold-Site";
/**
 * The header a custom site's Worker proves the site it names in SITE_HEADER
 * with: the BACKGOLD_SITE_TOKEN its deploy was given, sent on every read
 * through its BACKGOLD_API binding.
 */
declare const SITE_TOKEN_HEADER = "X-BackGold-Site-Token";
/**
 * A published document as served from `apiOrigin`: its description gains
 * where its key works over MCP. With `signIn` (the /api/v1 reference) it
 * says instead that a person connects by signing in and picking their
 * organizations, and that a key still works there for scripts. Built per request, so each environment
 * names its own /mcp.
 */
declare function withMcpNote<T extends {
    info: {
        description: string;
    };
}>(spec: T, apiOrigin: string, opts?: {
    signIn: boolean;
}): T;

export { type ApiOperation, ORG_HEADER, type ParamSpec, SITE_HEADER, SITE_TOKEN_HEADER, withMcpNote };
