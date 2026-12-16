# VRP_Mandarin

Mandarin's source. The JSON, .env, and other sensitive files are excluded. Hopefully you'll find this interesting.

AI was only used for tab autocomplete (e.g. finishing a line and saving me keystrokes)

## Foreword

- This wasn't really designed for anyone but me to read
- I need to learn how to use git better
- Your brain will hurt reading this. Sorry!
- Please sign your commits and follow the [conventional commit spec](https://www.conventionalcommits.org/en/v1.0.0/)

## Features

- Extremely minimal data tracking
  - Uses Discord as the source of data and truth - little user content is stored
- Character management
  - Allows querying threads by member
  - Tracks character status using tags
  - Automatically locks threads where the original message is deleted
  - Commands for approval, rejection, and retirement (Cooldown included)
- Badges
  - Award members with special badges
- Server moderation
  - Manually fire events in case bot misses something
  - Automatically create moderation incident threads, masking the creator's identity for privacy
- Games
  - Apricot's Mastermind
  - To be written by Shoggoth author
- wiki.js integration
  - Automatic deactivation on role loss or server leave
  - (See the SCIM event files for more details)

## Intents

This bot requires privileged intents. You will need to apply for them should your bot pass the 10,000 user threshold. This will aid your application

1. Message Content

- Purpose: This bot tracks the content of new character submissions in forum channels. This cannot be achieved through any other means, other than the user pasting in the content which would defeat the purpose of the content. Additionally, the bot features an embedding feature for wiki content to spare users a trip to an off-platform site.
- Samples: Take a screenshot of the messages appearing on character creation and the wiki embed messages

2. Guild Members

- Purpose: This bot tracks the guild member update and leave event to deprovision their associated wiki accounts. This cannot be achieved through other means, as the wiki only checks a user's authorization when their cookie expires, the user logs out, or a wiki admin logs out all users. This bot provides a security service to the wiki by ensuring only members of the server are allowed to access and edit the wiki.
- Samples: Update the roles of a member and screenshot their account getting changed in the user tab of the administration section of wiki.js

This is not a substitute to you doing your own due dilligence with your application. The above is provided as a starting point and you can modify the language as you see fit. Additionally, any edits you make to this source may change the answers and required intents. For example, disabling the SCIM will remove your need for the guild members intent.
