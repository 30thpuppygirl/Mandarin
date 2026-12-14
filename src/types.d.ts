import type {
  ChatInputCommandInteraction,
  Client,
  Message,
  SlashCommandBuilder,
} from "discord.js";
import type { Sequelize } from "sequelize";
import type { initModels } from "./models/init-models.js";
import SCIMMY from "scimmy";

export interface Mandarin extends Client {
  scimmy: SCIMMY;
  sequelize: Sequelize;
  models: ReturnType<typeof initModels>;
}

export type ThreadIndex = {
  [channelId: string]: {
    [userId: string]: string[];
  };
};

export interface RunArgs {
  client: Mandarin;
}

export interface CommandRunArgs extends RunArgs {
  interaction: ChatInputCommandInteraction;
}

export interface MessageHandlerArgs extends RunArgs {
  message: Message;
}

export type CommandMap = Map<
  string,
  {
    meta: SlashCommandBuilder;
    run: (props: CommandRunArgs) => Promise<void>;
  }
>;

export type ScimListResponse<T> = {
  schemas: ("urn:ietf:params:scim:api:messages:2.0:ListResponse" | string)[];
  totalResults: number;
  itemsPerPage: number;
  startIndex: number;
  Resources: T[];
};

export type ScimErrorResponse = {
  schemas: ("urn:ietf:params:scim:api:messages:2.0:Error" | string)[];
  status: number;
  scimType: string;
  detail: string;
};

export type ScimUser = {
  schemas: string[];
  id: string;
  userName: string;
  name: {
    formatted: string;
  };
  displayName: string;
  active: boolean;
  emails: {
    value: string;
    type: string;
    primary: boolean;
  }[];
  timezone: string;
  groups: {
    value: string;
    display: string;
    $ref: string;
    type: string;
  }[];
  meta: {
    resouceType: string;
    created: string;
    lastModified: string;
    location: string;
  };
};

export type ScimGroup = {
  schemas: ("urn:ietf:params:scim:schemas:core:2.0:Group" | string)[];
  id: string;
  displayName: string;
  members: {
    value: string;
    display: string;
    $ref: string;
    type: string;
  }[];
  meta: {
    resourceType: string;
    created: string;
    lastModified: string;
    location: string;
  };
};

export type ScimBulkOperation = (
  | {
      method: "GET";
    }
  | {
      method: "PATCH";
      data: {
        schemas: ["urn:ietf:params:scim:api:messages:2.0:PatchOp"];
        Operations: ScimPatchOperation[];
      };
    }
  | {
      method: "POST" | "PUT" | "DELETE";
      data: {
        schemas: string[];
        Operations: unknown;
      };
    }
) & {
  path: string;
  bulkId?: string;
};

export type ScimPatchOperation = {
  op: "add" | "remove" | "replace";
  path?: string;
  value?: unknown;
};
