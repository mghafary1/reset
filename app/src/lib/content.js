// Daily quotes, one per day, in order.
export const QUOTES = [
  ["You have power over your mind, not outside events. Realize this, and you will find strength.", "Marcus Aurelius"],
  ["Waste no more time arguing what a good man should be. Be one.", "Marcus Aurelius"],
  ["The impediment to action advances action. What stands in the way becomes the way.", "Marcus Aurelius"],
  ["Very little is needed to make a happy life; it is all within yourself, in your way of thinking.", "Marcus Aurelius"],
  ["At dawn, when you are slow to rise, tell yourself: I am rising to do the work of a human being.", "Marcus Aurelius"],
  ["If it is not right, do not do it; if it is not true, do not say it.", "Marcus Aurelius"],
  ["Confine yourself to the present.", "Marcus Aurelius"],
  ["Dig within. Within is the wellspring of good.", "Marcus Aurelius"],
  ["The happiness of your life depends upon the quality of your thoughts.", "Marcus Aurelius"],
  ["Begin at once to live.", "Seneca"],
  ["We suffer more often in imagination than in reality.", "Seneca"],
  ["While we wait for life, life passes.", "Seneca"],
  ["Difficulties strengthen the mind, as labor does the body.", "Seneca"],
  ["It is not that we have a short time to live, but that we waste a lot of it.", "Seneca"],
  ["Every new beginning comes from some other beginning's end.", "Seneca"],
  ["No man is free who is not master of himself.", "Epictetus"],
  ["First say to yourself what you would be; and then do what you have to do.", "Epictetus"],
  ["It's not what happens to you, but how you react to it that matters.", "Epictetus"],
  ["Wealth consists not in having great possessions, but in having few wants.", "Epictetus"],
  ["Don't explain your philosophy. Embody it.", "Epictetus"],
  ["Men are disturbed not by things, but by the views which they take of them.", "Epictetus"],
  ["All human wisdom is contained in these two words: wait and hope.", "Alexandre Dumas, The Count of Monte Cristo"],
  ["It does not matter how slowly you go, as long as you do not stop.", "Confucius"],
  ["The man who moves a mountain begins by carrying away small stones.", "Confucius"],
  ["Well begun is half done.", "Aristotle"],
  ["Patience and time do more than strength or passion.", "Jean de La Fontaine"],
  ["Man only likes to count his troubles; he doesn't calculate his happiness.", "Fyodor Dostoevsky, Notes from Underground"],
  ["To go wrong in one's own way is better than to go right in someone else's.", "Fyodor Dostoevsky, Crime and Punishment"],
  ["He who has a why to live can bear almost any how.", "Friedrich Nietzsche"],
  ["Habit is a second nature that destroys the first.", "Blaise Pascal"]
];

// Starting bookshelf. Keep the ids: progress and the library files are keyed by them.
// upd: bump it to push a change in title, author or note to existing devices.
export const BOOKS = [
  { id: "b01", title: "The Shadow of the Wind", author: "Carlos Ruiz Zafón", status: "Reading", note: "Evenings" },
  { id: "b02", title: "Meditations", author: "Marcus Aurelius, translated by George Long", status: "Reading", note: "A page or two each morning", upd: 2 },
  { id: "b11", title: "The Count of Monte Cristo", author: "Alexandre Dumas", status: "Up next", note: "The one you finished in a week" },
  { id: "b03", title: "The Three Musketeers", author: "Alexandre Dumas", status: "Up next" },
  { id: "b04", title: "Notes from Underground", author: "Fyodor Dostoevsky, translated by Constance Garnett", status: "Up next", upd: 2 },
  { id: "b05", title: "Crime and Punishment", author: "Fyodor Dostoevsky, translated by Constance Garnett", status: "Up next", upd: 2 },
  { id: "b06", title: "Letters from a Stoic", author: "Seneca, translated by Richard M. Gummere (Moral Letters to Lucilius)", status: "Up next", upd: 2 },
  { id: "b07", title: "The Obstacle Is the Way", author: "Ryan Holiday", status: "Up next" },
  { id: "b08", title: "Papillon", author: "Henri Charrière", status: "Up next" },
  { id: "b09", title: "Shōgun", author: "James Clavell", status: "Up next" },
  { id: "b10", title: "The Brothers Karamazov", author: "Fyodor Dostoevsky, translated by Constance Garnett", status: "Up next", note: "Save for when you're hooked", upd: 2 }
];

// Free public-domain ebooks in app/public/books (Standard Ebooks editions), keyed by book id.
// To add one: put name.epub in public/books, its cover as public/books/covers/name.jpg, then add the id here.
export const LIBRARY = {
  b02: "marcus-aurelius_meditations_george-long",
  b04: "fyodor-dostoevsky_notes-from-underground_constance-garnett",
  b05: "fyodor-dostoevsky_crime-and-punishment_constance-garnett",
  b06: "seneca_moral-letters-to-lucilius_richard-m-gummere",
  b10: "fyodor-dostoevsky_the-brothers-karamazov_constance-garnett",
  b11: "alexandre-dumas_the-count-of-monte-cristo_chapman-and-hall"
};
export const bookFile = (id) => LIBRARY[id] && `./books/${LIBRARY[id]}.epub`;
export const bookCover = (id) => LIBRARY[id] && `./books/covers/${LIBRARY[id]}.jpg`;
