'use strict';
// Each shelf entry represents a physical book or set. Track progress at entry level.
const collection = [
  {title:'Supercommunicators', kind:'Nonfiction', by:'Charles Duhigg', status:'Currently reading', icon:'wave', bg:'#eadfcb', fg:'#533a29', cover:'https://images.penguinrandomhouse.com/cover/9780593243916', note:'How to Unlock the Secret Language of Connection.'},
  {title:'Avatar Aang: The Last Airbender', kind:'Novel', by:'Allison King', status:'Currently reading', icon:'moon', bg:'#253442', fg:'#fff2cf', cover:'https://www.abramsbooks.com/cover_images/1/9781419787591_s3.jpg', note:'The novelization of the animated film.'},
  {title:'Miraculous: Tales of Ladybug & Cat Noir', kind:'Manga', by:'Koma Warita and Riku Tsuchida', status:'Currently reading', icon:'lantern', bg:'#a72947', fg:'#fff3d8', cover:'https://images.penguinrandomhouse.com/cover/9798888776599', note:'Complete Manga Omnibus, collecting the three manga volumes.'},
  {title:'3000 Years of Black Poetry', kind:'Poetry', by:'Edited by Alan Lomax and Raoul Abdul', status:'Currently reading', icon:'lantern', bg:'#285c50', fg:'#fff0cd', cover:'/bookshelf/covers/3000-years-of-black-poetry.webp', note:'An anthology from Dodd, Mead & Company.'},
];

const avatarVolume = (title, isbn, note, status='Currently reading') => ({
  title, kind:'Novel', by:'F.C. Yee', status, note,
  icon:'house', bg:'#6c4642', fg:'#fff1d6',
  cover:`https://www.abramsbooks.com/cover_images/${isbn.at(-1)}/${isbn}_s3.jpg`
});
const vizVolume = (title, by, isbn10, note) => ({
  title, kind:'Manga', by, status:'Finished reading', note,
  icon:'wave', bg:'#324875', fg:'#fff0cf',
  cover:`https://dw9to29mmj727.cloudfront.net/products/${isbn10}.jpg`
});
collection.push(
  avatarVolume('The Rise of Kyoshi','9781419735042','The Kyoshi Novels · Book 1','Finished reading'),
  avatarVolume('The Shadow of Kyoshi','9781419735059','The Kyoshi Novels · Book 2'),
  avatarVolume('The Dawn of Yangchen','9781419756771','The Yangchen Novels · Book 1'),
  avatarVolume('The Legacy of Yangchen','9781419756795','The Yangchen Novels · Book 2'),
  vizVolume('My Hero Academia, Vol. 40','Kohei Horikoshi','1974752739','Volume 40 of the original manga.'),
  vizVolume('My Hero Academia, Vol. 41','Kohei Horikoshi','1974755886','Volume 41 of the original manga.'),
  vizVolume('My Hero Academia, Vol. 42','Kohei Horikoshi','1974759180','The final volume of the original manga.'),
  vizVolume('Naruto, Vol. 72','Masashi Kishimoto','1421582848','Uzumaki Naruto, the final manga volume and the conclusion of the story adapted as Naruto Shippuden.'),
  {title:'Teenage Mutant Ninja Turtles: The Last Ronin',kind:'Comic',by:'Kevin Eastman, Peter Laird, and Tom Waltz',status:'Finished reading',note:'The original IDW miniseries, collected in one volume.',icon:'moon',bg:'#273934',fg:'#fff0cf',cover:'https://images.penguinrandomhouse.com/cover/9781684058419'}
);

// Newly added finished titles from Kenyang's reading list.
collection.unshift(
 {title:'Never Caught',kind:'Nonfiction',by:'Erica Armstrong Dunbar',status:'Finished reading',
  note:'Historian Erica Armstrong Dunbar traces how Ona Judge escaped enslavement and evaded George and Martha Washington’s attempts to bring her back.',
  icon:'house',bg:'#a77b60',fg:'#fff6e4',cover:'/bookshelf/covers/never-caught.webp'},
 {title:'Punch Me Up to the Gods',kind:'Nonfiction',by:'Brian Broome',status:'Finished reading',
  note:'A coming-of-age memoir about growing up Black and gay in Ohio, with a foreword by Yona Harvey.',
  icon:'wave',bg:'#242221',fg:'#ffd396',squareArt:true,cover:'/bookshelf/covers/punch-me-up-to-the-gods.webp'}
);

collection.unshift({
 title:'Wonder',kind:'Novel',by:'R. J. Palacio',status:'Finished reading',
 note:'Auggie Pullman, who has been homeschooled, enters fifth grade and navigates friendship, belonging, and how others see him.',
 icon:'moon',bg:'#69bfd7',fg:'#142a39',cover:'/bookshelf/covers/wonder.webp'
});
