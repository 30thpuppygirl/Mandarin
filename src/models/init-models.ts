import type { Sequelize } from "sequelize";
import type { badgesAttributes, badgesCreationAttributes } from "./badges.js";
import { badges as _badges } from "./badges.js";
import type {
  charactersAttributes,
  charactersCreationAttributes,
} from "./characters.js";
import { characters as _characters } from "./characters.js";
import type {
  consentAttributes,
  consentCreationAttributes,
} from "./consent.js";
import { consent as _consent } from "./consent.js";
import type {
  owned_badgesAttributes,
  owned_badgesCreationAttributes,
} from "./owned_badges.js";
import { owned_badges as _owned_badges } from "./owned_badges.js";
import type {
  retirementsAttributes,
  retirementsCreationAttributes,
} from "./retirements.js";
import { retirements as _retirements } from "./retirements.js";
import type {
  sticky_messagesAttributes,
  sticky_messagesCreationAttributes,
} from "./sticky_messages.js";
import { sticky_messages as _sticky_messages } from "./sticky_messages.js";

export {
  _badges as badges,
  _characters as characters,
  _consent as consent,
  _owned_badges as owned_badges,
  _retirements as retirements,
  _sticky_messages as sticky_messages,
};

export type {
  badgesAttributes,
  badgesCreationAttributes,
  charactersAttributes,
  charactersCreationAttributes,
  consentAttributes,
  consentCreationAttributes,
  owned_badgesAttributes,
  owned_badgesCreationAttributes,
  retirementsAttributes,
  retirementsCreationAttributes,
  sticky_messagesAttributes,
  sticky_messagesCreationAttributes,
};

export function initModels(sequelize: Sequelize) {
  const badges = _badges.initModel(sequelize);
  const characters = _characters.initModel(sequelize);
  const consent = _consent.initModel(sequelize);
  const owned_badges = _owned_badges.initModel(sequelize);
  const retirements = _retirements.initModel(sequelize);
  const sticky_messages = _sticky_messages.initModel(sequelize);

  owned_badges.removeAttribute("id"); // This table intentionally lacks a primary key

  owned_badges.belongsTo(badges, { as: "badge", foreignKey: "badgeId" });
  badges.hasMany(owned_badges, { as: "owned_badges", foreignKey: "badgeId", onDelete: 'cascade' });

  return {
    badges: badges,
    characters: characters,
    consent: consent,
    owned_badges: owned_badges,
    retirements: retirements,
    sticky_messages: sticky_messages,
  };
}
