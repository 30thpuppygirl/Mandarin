import * as Sequelize from "sequelize";
import { DataTypes, Model, Optional } from "sequelize";

export interface sticky_messagesData {
  content: string;
  lastMessage: string;
}
export interface sticky_messagesAttributes {
  channelId: string;
  data: sticky_messagesData;
}

export type sticky_messagesPk = "channelId";
export type sticky_messagesId = sticky_messages[sticky_messagesPk];
export type sticky_messagesOptionalAttributes = never;
export type sticky_messagesCreationAttributes = Optional<
  sticky_messagesAttributes,
  sticky_messagesOptionalAttributes
>;

export class sticky_messages
  extends Model<sticky_messagesAttributes, sticky_messagesCreationAttributes>
  implements sticky_messagesAttributes
{
  declare channelId: string;
  declare data: sticky_messagesData;
  declare createdAt: Date;
  declare updatedAt: Date;

  static initModel(sequelize: Sequelize.Sequelize): typeof sticky_messages {
    return sticky_messages.init(
      {
        channelId: {
          type: DataTypes.CHAR(22),
          allowNull: false,
          primaryKey: true,
        },
        data: {
          type: DataTypes.JSON,
          allowNull: false,
        },
      },
      {
        sequelize,
        tableName: "sticky_messages",
        timestamps: true,
        indexes: [
          {
            name: "PRIMARY",
            unique: true,
            using: "BTREE",
            fields: [{ name: "channelId" }],
          },
        ],
      },
    );
  }
}
