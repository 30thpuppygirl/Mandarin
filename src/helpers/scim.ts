import { ScimBulkOperation, ScimGroup, ScimUser } from "../types.js";

/**
 * Fetches a SCIM resource from the configured SCIM endpoint
 * @param path The path to the SCIM resource (e.g., "/Users" or "/Groups")
 * @param options Optional fetch options (method, headers, body, etc.)
 * @returns The fetch Response object
 * @see {@link bulkRequest() `bulkRequest()`} for bulk requests
 */
export async function request(
  path: string,
  options?: RequestInit,
): Promise<Response> {
  if (!process.env.WIKI_URL || !process.env.WIKI_KEY) {
    throw new Error("WIKI_URL or WIKI_KEY environment variables are not set.");
  }

  // If partial, prepend WIKI_URL. Otherwise, use as is
  const url = path.startsWith("/")
    ? process.env.WIKI_URL + "/_scim/v2" + path
    : path;
  // This is literally just a fetch wrapper
  return fetch(url, {
    ...options,
    headers: {
      ...options?.headers,
      authorization: `Bearer ${process.env.WIKI_KEY}`,
    },
  });
}

/**
 * Runs a "bulk" SCIM request
 * @param Operations The operations to perform in bulk
 * @returns The fetch Response object
 * @see {@link request() `request()`} for single requests
 */
export async function bulkRequest(
  Operations: ScimBulkOperation[],
): Promise<Response> {
  return request("/Bulk", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      Operations,
      schemas: ["urn:ietf:params:scim:api:messages:2.0:BulkRequest"],
    }),
  });
}

/**
 * Fetches a SCIM user by their Discord user ID
 * @param userId The Discord user ID to fetch
 * @returns The SCIM user object, or null if not found
 */
export async function getUser(userId: string): Promise<ScimUser | null> {
  const filter = new URLSearchParams({
    filter: `userName eq "discord+${userId}@wikijs.local"`,
  });
  return request(`/Users?${filter.toString()}`)
    .then((r) => r.json())
    .then((data) => {
      if (Array.isArray(data?.Resources) && data.Resources.length > 0) {
        return data.Resources[0] as ScimUser;
      }
      return null;
    })
    .catch((err) => {
      console.error("Failed to get user from wiki SCIM", err);
      return null;
    });
}

/**
 * Fetches multiple SCIM users by their Discord user IDs in bulk
 * @param {string[]} userIds Discord user IDs
 * @returns {Record<string, ScimUser | null>} A record of SCIM user objects
 * @see {@link getUser() `getUser()`} for single fetching
 */
export async function bulkGetUsers(
  userIds: string[],
): Promise<Record<string, ScimUser | null>> {
  // Create the fetch operation for each user ID
  const operations = userIds.map((userId) => {
    const filter = new URLSearchParams({
      filter: `userName eq "discord+${userId}@wikijs.local"`,
    });
    return {
      method: "GET",
      path: `/Users?${filter.toString()}`,
    } as {
      method: "GET";
      path: string;
    };
  });

  const resp = await bulkRequest(operations)
    .then((r) => r.json())
    .catch((err) => {
      console.error("Failed to bulk get users from wiki SCIM", err);
      return { Operations: [] };
    });

  // By default, all results are null until we find a match
  return userIds.reduce(
    (acc, userId) => {
      if (!Array.isArray(resp?.Operations)) {
        acc[userId] = null;
        return acc;
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      acc[userId] = resp.Operations.find((op: any) => {
        return (
          op.method === "GET" &&
          Array.isArray(op.response?.Resources) &&
          op.response.Resources.some(
            (user: ScimUser) =>
              user.userName === `discord+${userId}@wikijs.local`,
          )
        );
      })?.response?.Resources?.[0] as ScimUser;
      return acc;
    },
    {} as Record<string, ScimUser | null>,
  );
}

/**
 * Fetches a SCIM group by its display name (role ID)
 * @param {string} roleId The role ID to fetch
 * @returns {Promise<ScimGroup | null>} The SCIM group object, or null if not found
 * @see {@link bulkGetGroups()  bulkGetGroups()`} for bulk fetching
 */
export async function getGroup(roleId: string): Promise<ScimGroup | null> {
  const filter = new URLSearchParams({
    filter: `displayName eq "${roleId}"`,
  });
  return request(`/Groups?${filter.toString()}`)
    .then((r) => r.json())
    .then((data) => {
      if (Array.isArray(data?.Resources) && data.Resources.length > 0) {
        return data.Resources[0] as ScimGroup;
      }
      return null;
    })
    .catch((err) => {
      console.error("Failed to get group from wiki SCIM", err);
      return null;
    });
}

/**
 * Fetches multiple SCIM groups by their display names in bulk
 * @param {string[]} roleIds Role IDs
 * @returns {Promise<Record<string, ScimGroup | null>>} A record of SCIM group objects
 * @see {@link getGroup() `getGroup()`} for single fetching
 */
export async function bulkGetGroups(
  roleIds: string[],
): Promise<Record<string, ScimGroup | null>> {
  // Create the fetch operation for each role ID
  const operations = roleIds.map((roleId) => {
    const filter = new URLSearchParams({
      filter: `displayName eq "${roleId}"`,
    });
    return {
      method: "GET",
      path: `/Groups?${filter.toString()}`,
    } as {
      method: "GET";
      path: string;
    };
  });

  // Send the bulk request to the SCIM endpoint
  const resp = await bulkRequest(operations)
    .then((r) => r.json())
    .catch((err) => {
      console.error("Failed to bulk get groups from wiki SCIM", err);
      return { Operations: [] };
    });

  // By default, all results are null until we find a match
  return roleIds.reduce(
    (acc, roleId) => {
      if (!Array.isArray(resp?.Operations)) {
        acc[roleId] = null;
        return acc;
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      acc[roleId] = resp.Operations.find((op: any) => {
        return (
          op.method === "GET" &&
          Array.isArray(op.response?.Resources) &&
          op.response.Resources.some(
            (group: ScimGroup) => group.displayName === roleId,
          )
        );
      })?.response?.Resources?.[0] as ScimGroup;
      return acc;
    },
    {} as Record<string, ScimGroup | null>,
  );
}
