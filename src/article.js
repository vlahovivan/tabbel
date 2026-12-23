const ARTICLES = { m: 'ο', f: 'η', n: 'το' };

export const withArticle = ({ word, gender }) => [ARTICLES[gender], word].filter(Boolean).join(' ');
