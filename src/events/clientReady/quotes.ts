import { Client } from 'discord.js';

export default async function (client: Client): Promise<void> {
  const QUOTES = [
    "~So can we wander for a spell? Or live in parallel? I wanna know it's true to be like you. My heart beats a rhythm out of tune~",
    'If eating prey is your power, what are you without prey?',
    'Roses are red, violets are blue, my name is Mandarin, and I will eat you.',
    'Why am I here? Just to suffer?',
    '\\*insert a quote about being a fox here\\*',
    'Sometimes I wonder if Yuki Q will do something about me, but then I remember she is busy',
    '{user} is a bottom and I will not be silenced',
    'Next to send a message is a permaslut',
    "Tick tock tick it's vore o'clock",
    "Would be a shame to tag all your character as perma'd, right {user}?~",
    "Huff my scent one more time {user} and I'm going to make sure you're in the station logs",
    "It's lunch hour and not enough food has been eaten yet to justify that, so get in",
    'The station reformation machines are currently unavailable. Please try again later',
    'Eenie, meenie, miney, mo,\nWhy would I eat you tho?',
    'If you have a complaint {user}, please file yourself inside my gut and I will get to you when I am available to~',
    'Owning a musket for Mojave defense almost makes you wish for a nuclear winter. But you know what I like more than a nuclear winter? Knowledge. In fact, you can make your Volt turn white, if you pull out enough. But you know what? Something happened that changed my life. I bumped into a musket. And another musket. And a few more musket. I found five musket. Anyway... I need to take my meds.',
    'Owning a musket for Mojave defense almost makes you wish for a nuclear winter. But you know what I like more than a nuclear winter? Knowledge. In fact, you can make your Volt turn white, if you pull out enough. But you know what? Something happened that changed my life. I bumped into a musket. And another musket. And a few more musket. I found five musket. Anyway... I need to take my meds.',
    "DID YA KNOW??? Gordon Ramsay had a dwarf porn-star lookalike who was supposedly eaten by badgers in Wales. Then they said the whole story was fake. IT'S NOT IT'S REAL, THE FOXES DID IT!! Badgers don't eat celebrities. Foxes do!",
    "DID YA KNOW??? Gordon Ramsay had a dwarf porn-star lookalike who was supposedly eaten by badgers in Wales. Then they said the whole story was fake. IT'S NOT IT'S REAL, THE FOXES DID IT!! Badgers don't eat celebrities. Foxes do!",
    '> Did you know? Tangerine is one of the most sweetest and kind fox\n- Willow the Food 🍓', // Willow
    "Oh are you into my big sloshy woshy belly welly? My massive preddy gurgly tum tum fullof people person oowoo? My huge churning belly welly? My gigantic gutty wutty? Ready to be fatty watty on my bummy wummy? Bouncing on my hippy whippies? oowoo You're gonna be so sloshy sloshy in my chumby tumby all mine 5ever so taste yum yum~ slorp", // Engi
    'You get a perma. You get a perma! Even you {user}! EVERYONE GETS A PERMA!', // Furi
    'If you stare at the prey smelter long enough, the prey smelter stares back...', // "I looked death in the eye and death looked back - Kaif" (Me)
    'I might not know how to say the right words, and I definitely eat more than I should... but whenever I look at you, my heart feels as full as my stomach.',
    'Remember, any prey assets without a living owner belong to station administration. Do you know how expensive it is to run a space station? Also, all the tax collectors keep getting eaten.',
    "I may be Mandarin, that doesn't mean you can peel me. I may be sour, that doesn't make me a lemon. But I could be a date, cause I can most definitely leave you dry and thirsty~",
    'Please woof on it until they barkin wild style all night, {user}',
  ];

  async function postQuote(index: null | number = null) {
    if (!process.env.DISCORD_GENERAL) return;
    const general = await client.channels.fetch(process.env.DISCORD_GENERAL);
    if (!general || !general.isSendable()) return;

    // Check if we posted within the last 3 messages
    const messages = await general.messages.fetch({ limit: 3 });
    if (messages.some((msg) => msg.author.id === client.user?.id)) {
      return;
    }

    general.send({
      content: QUOTES[index ?? Math.floor(Math.random() * QUOTES.length)].replace(
        '{user}',
        messages.first()?.author?.toString() ?? '-.-'
      ),
    });
  }
  setInterval(postQuote, 1000 * 60 * 60 * 1.85); // Every 1.85 hours
  if (!process.env.SKIP_INIT_QUOTE) {
    postQuote();
  }
}
