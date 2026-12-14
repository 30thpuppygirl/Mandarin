import { GuildMember } from "discord.js";
import { bulkGetGroups, getUser, request } from "../../helpers/scim.js";
import { Mandarin, ScimGroup } from "../../types.js";

export default async function (
  _: Mandarin,
  oldMember: GuildMember,
  member: GuildMember,
) {
  // Skip if SCIM is not configured
  if (
    !process.env.WIKI_URL ||
    !process.env.WIKI_KEY ||
    !process.env.DISCORD_MEMBER
  )
    return;
  // Skip if no roles changed
  if (oldMember.roles.cache.size === member.roles.cache.size) return;

  // Get the user in SCIM
  const user = await getUser(member.id);
  if (!user) {
    return;
  }

  await member
    .fetch(true)
    .catch((err) =>
      console.error(
        "Failed to fetch member, might deactivate an account incorrectly",
        member.id,
        err,
      ),
    );

  // Figure out what roles IDs they gained and lost
  const gainedRoles = member.roles.cache
    .filter((r) => !oldMember.roles.cache.has(r.id))
    .map((r) => r.id);
  const lostRoles = oldMember.roles.cache
    .filter((r) => !member.roles.cache.has(r.id))
    .map((r) => r.id);
  // Use a bulk request as opposed to lots of smaller ones
  const allGroups = await bulkGetGroups([...gainedRoles, ...lostRoles]);
  // Filter the list to the gained and lost groups
  const gainedGroups = gainedRoles
    .map((roleId) => allGroups[roleId])
    .filter((g): g is ScimGroup => g !== null);
  const lostGroups = lostRoles
    .map((roleId) => allGroups[roleId])
    .filter((g): g is ScimGroup => g !== null)
    // Filter out groups gained, since that'd be a no-op
    .filter((g) => gainedRoles.every((r) => r !== g.displayName));

  // Check if user has station role
  const isActive = member.roles.cache.has(process.env.DISCORD_MEMBER);

  // Add debug message that looks a lot nicer
  // than just a SCIM output
  const name = member.nickname ?? member.displayName ?? member.user.username;
  console.info(
    `${name} (${member.id}) gained ${gainedGroups.length} groups and lost ${lostGroups.length} groups. Active? ${isActive}`,
  );

  // Used in bulk operations for identifying the user
  const userMembership = [{ value: user.id }];

  // Create bulk operations (avoid later indentation)
  const operations = [
    {
      method: "PATCH",
      path: `/Users/${user.id}`,
      bulkId: "userActivation",
      data: {
        schemas: ["urn:ietf:params:scim:api:messages:2.0:PatchOp"],
        Operations: [
          {
            // Set user activation
            op: "replace",
            path: "active",
            value: isActive,
          },
          {
            // Update display name
            op: "replace",
            path: "displayName",
            value:
              user.displayName.replace(/ \(Deactivated\)$/g, "") +
              (isActive ? "" : " (Deactivated)"),
          },
        ],
      },
    },
    ...lostGroups.map((group) => ({
      method: "PATCH",
      path: `/Groups/${group.id}/members`,
      bulkId: "groupRemoval_" + group.id,
      data: {
        // Remove the user from the group they lost the role of
        schemas: ["urn:ietf:params:scim:api:messages:2.0:PatchOp"],
        Operations: [
          {
            op: "remove",
            path: "members",
            value: userMembership,
          },
        ],
      },
    })),
    ...gainedGroups.map((group) => ({
      method: "PATCH",
      path: `/Groups/${group.id}/members`,
      bulkId: "groupAddition_" + group.id,
      data: {
        // Add the user to the group they gained the role of
        schemas: ["urn:ietf:params:scim:api:messages:2.0:PatchOp"],
        Operations: [
          {
            op: "add",
            path: "members",
            value: userMembership,
          },
        ],
      },
    })),
  ];

  // Send the update request
  const updateRequest = await request("/Bulk", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      Operations: operations,
      schemas: ["urn:ietf:params:scim:api:messages:2.0:BulkRequest"],
    }),
  })
    .then((r) => r.json())
    .catch((err) =>
      console.error(
        "Failed to update user in wiki SCIM",
        user.id,
        member.id,
        err,
      ),
    );

  if (!updateRequest || !updateRequest.id) {
    console.error(
      "Update request appears to have failed",
      user.id,
      member.id,
      updateRequest,
    );
  } else {
    console.info(
      "Update request in wiki SCIM was successful(?)",
      JSON.stringify(updateRequest.schemas),
    );
  }
}
