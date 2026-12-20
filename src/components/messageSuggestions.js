/**
 * Smart Christmas Message Suggestion Collections (30 Curated Messages)
 * 3 independent fields × 10 professionally written options each,
 * with distinct tone/category labels and harmony groups so
 * "Create a Complete Surprise" always produces a coherent trio.
 */

export const MAIN_CHRISTMAS_SUGGESTIONS = [
  {
    id: 'main-1',
    tone: 'Heartwarming',
    group: 'warm',
    text: 'May this Christmas fill your heart with happiness, your home with warmth and your life with countless beautiful memories.'
  },
  {
    id: 'main-2',
    tone: 'Beautiful & Meaningful',
    group: 'warm',
    text: 'Wishing you a season filled with magical moments, genuine smiles and everything that makes life beautiful.'
  },
  {
    id: 'main-3',
    tone: 'Deep & Thoughtful',
    group: 'reflective',
    text: 'May every little light of Christmas remind you that beautiful things are always worth believing in.'
  },
  {
    id: 'main-4',
    tone: 'Festive & Joyful',
    group: 'festive',
    text: "Here's to laughter, love, unforgettable memories and a Christmas that feels truly special."
  },
  {
    id: 'main-5',
    tone: 'Elegant',
    group: 'reflective',
    text: 'May the magic of Christmas bring you peace, happiness and endless reasons to smile.'
  },
  {
    id: 'main-6',
    tone: 'Emotional',
    group: 'warm',
    text: 'Wishing you warmth in your heart, joy in your days and love in every little moment.'
  },
  {
    id: 'main-7',
    tone: 'Friendly',
    group: 'festive',
    text: 'May your Christmas be as wonderful as the happiness you bring to the people around you.'
  },
  {
    id: 'main-8',
    tone: 'Short & Sweet',
    group: 'festive',
    text: 'Sending you a little Christmas magic and a whole lot of happiness.'
  },
  {
    id: 'main-9',
    tone: 'Inspirational',
    group: 'reflective',
    text: 'May this festive season open the doors to beautiful beginnings and unforgettable experiences.'
  },
  {
    id: 'main-10',
    tone: 'Cheerful',
    group: 'festive',
    text: "Here's wishing you a Christmas filled with love, laughter and moments you'll cherish forever."
  }
];

export const SPECIAL_PERSONAL_SUGGESTIONS = [
  {
    id: 'special-1',
    tone: 'Someone Special',
    group: 'warm',
    text: "No matter how busy life gets, some people will always remain special. You're one of them."
  },
  {
    id: 'special-2',
    tone: 'Gratitude',
    group: 'warm',
    text: "I'm genuinely grateful to have someone like you in my life."
  },
  {
    id: 'special-3',
    tone: 'Long Distance',
    group: 'reflective',
    text: 'Distance may keep us apart, but it can never make the beautiful memories disappear.'
  },
  {
    id: 'special-4',
    tone: 'Close Friendship',
    group: 'festive',
    text: 'Thank you for being part of my journey and making ordinary moments unforgettable.'
  },
  {
    id: 'special-5',
    tone: 'Appreciation',
    group: 'warm',
    text: 'Some people make life brighter just by being in it. Thank you for being that person.'
  },
  {
    id: 'special-6',
    tone: 'Family & Warmth',
    group: 'warm',
    text: 'I hope life gives you all the happiness you deserve.'
  },
  {
    id: 'special-7',
    tone: 'Beautiful Memories',
    group: 'festive',
    text: 'Even the smallest moments become special when shared with the right people.'
  },
  {
    id: 'special-8',
    tone: 'Emotional Connection',
    group: 'reflective',
    text: "Here's a reminder that you are appreciated more than words can express."
  },
  {
    id: 'special-9',
    tone: 'Personal Encouragement',
    group: 'reflective',
    text: 'Whatever the coming year brings, I hope you never stop believing in yourself.'
  },
  {
    id: 'special-10',
    tone: 'Missing You · Cherished Bond',
    group: 'reflective',
    text: "Some connections are gifts in themselves, and I'm thankful for ours."
  }
];

export const CHRISTMAS_WISHES_SUGGESTIONS = [
  {
    id: 'wish-1',
    tone: 'Happiness & Success',
    group: 'festive',
    text: 'Wishing you endless happiness, good health and success in everything you pursue.'
  },
  {
    id: 'wish-2',
    tone: 'Dreams & Peace',
    group: 'reflective',
    text: 'May your dreams grow bigger and your worries become smaller.'
  },
  {
    id: 'wish-3',
    tone: 'New Adventures',
    group: 'festive',
    text: 'May the coming year bring new opportunities, beautiful adventures and unforgettable memories.'
  },
  {
    id: 'wish-4',
    tone: 'Inner Peace',
    group: 'warm',
    text: 'Wishing you peace in your heart, positivity in your mind and happiness in your everyday life.'
  },
  {
    id: 'wish-5',
    tone: 'Strength & Growth',
    group: 'reflective',
    text: 'May every challenge make you stronger and every achievement bring you closer to your dreams.'
  },
  {
    id: 'wish-6',
    tone: 'A Bright Year Ahead',
    group: 'festive',
    text: "Here's wishing you twelve months of happiness, growth and wonderful surprises."
  },
  {
    id: 'wish-7',
    tone: 'Warmth & Belonging',
    group: 'warm',
    text: 'May your life always be surrounded by people who genuinely care about you.'
  },
  {
    id: 'wish-8',
    tone: 'Extraordinary Beginnings',
    group: 'reflective',
    text: 'May this Christmas mark the beginning of something extraordinary.'
  },
  {
    id: 'wish-9',
    tone: 'Courage & Belief',
    group: 'reflective',
    text: 'Wishing you courage to chase your dreams and strength to overcome every obstacle.'
  },
  {
    id: 'wish-10',
    tone: 'Endless Possibilities',
    group: 'warm',
    text: 'May your days be filled with laughter, your nights with peace and your future with endless possibilities.'
  }
];

export const SUGGESTION_CATALOG = {
  message: {
    key: 'message',
    title: 'Christmas Message',
    subtitle: 'Choose a heartfelt opening for your personalised Christmas film.',
    items: MAIN_CHRISTMAS_SUGGESTIONS
  },
  specialMessage: {
    key: 'specialMessage',
    title: 'Special Personal Message',
    subtitle: 'Add a deeper personal sentiment for someone who means the world to you.',
    items: SPECIAL_PERSONAL_SUGGESTIONS
  },
  wishes: {
    key: 'wishes',
    title: 'Christmas Wishes',
    subtitle: 'Seal your message with a blessing for the year ahead.',
    items: CHRISTMAS_WISHES_SUGGESTIONS
  }
};

/**
 * Picks a random suggestion from a list while avoiding repeating the current/last choice.
 */
export function pickNonRepeatingSuggestion(items, excludeText = '', lastId = null) {
  const normalizedExclude = (excludeText || '').trim();
  const candidates = items.filter(
    (item) => item.id !== lastId && item.text.trim() !== normalizedExclude
  );
  const pool = candidates.length > 0 ? candidates : items;
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Generates a harmonious trio across all 3 fields so the combined letter reads
 * naturally and never sounds contradictory, while avoiding immediate repetition.
 */
export function pickHarmoniousCompleteSurprise(currentValues = {}, lastIds = {}) {
  const groups = ['warm', 'reflective', 'festive'];
  const chosenGroup = groups[Math.floor(Math.random() * groups.length)];

  const pickForField = (items, curText, lastId) => {
    const groupItems = items.filter((item) => item.group === chosenGroup);
    const nonRepeatGroup = groupItems.filter(
      (item) => item.id !== lastId && item.text.trim() !== (curText || '').trim()
    );
    if (nonRepeatGroup.length > 0) {
      return nonRepeatGroup[Math.floor(Math.random() * nonRepeatGroup.length)];
    }
    return pickNonRepeatingSuggestion(items, curText, lastId);
  };

  return {
    message: pickForField(MAIN_CHRISTMAS_SUGGESTIONS, currentValues.message, lastIds.message),
    specialMessage: pickForField(
      SPECIAL_PERSONAL_SUGGESTIONS,
      currentValues.specialMessage,
      lastIds.specialMessage
    ),
    wishes: pickForField(CHRISTMAS_WISHES_SUGGESTIONS, currentValues.wishes, lastIds.wishes)
  };
}
