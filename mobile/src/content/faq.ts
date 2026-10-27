// Default "Common questions" for product pages whose `faq` is empty.
export const DEFAULT_FAQ: { q: string; a: string }[] = [
  {
    q: 'How does tracking work?',
    a:
      'Every keepsake comes with a card and a QR code. Scan it in the app and you are matched with a real wild ' +
      'animal that scientists fitted with a tracking tag. You can follow its recorded journey on the map, step by step.',
  },
  {
    q: 'Does the tag harm the animal?',
    a:
      'Tags are fitted by trained researchers under permits, and are sized to be a small fraction of the animal\'s ' +
      'weight. Many fall off or stop on their own after a season or two.',
  },
  {
    q: "Why hasn't my animal moved?",
    a:
      'Tags only report when they can reach a satellite or phone network, so there can be quiet stretches. Some ' +
      'journeys are from past seasons, and some locations are shown with a delay to keep the animal safe.',
  },
  {
    q: 'Can I follow more than one animal?',
    a: 'Yes. Each keepsake unlocks a new animal, and you can follow as many as you like from the Animals tab.',
  },
];
