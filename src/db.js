const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, '..', 'data.json');

const SEED = {
  nextId: { categories: 4, posts: 1 },
  categories: [
    { id: 1, name: 'General' },
    { id: 2, name: 'Technology' },
    { id: 3, name: 'Random' },
  ],
  posts: [],
};

function load() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    return structuredClone(SEED);
  }
}

function save(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

const db = {
  categories: {
    all() {
      return load().categories;
    },
  },

  posts: {
    all(categoryId) {
      const data = load();
      const posts = categoryId
        ? data.posts.filter((p) => p.categoryId === Number(categoryId))
        : data.posts;
      return posts
        .slice()
        .sort((a, b) => (a.timeStamp < b.timeStamp ? 1 : -1))
        .map((p) => withCategory(p, data.categories));
    },

    find(id) {
      const data = load();
      const post = data.posts.find((p) => p.id === Number(id));
      return post ? withCategory(post, data.categories) : null;
    },

    create({ title, text, categoryId }) {
      const data = load();
      const id = data.nextId.posts++;
      const timeStamp = new Date().toISOString();
      const post = { id, title, text, timeStamp, categoryId: Number(categoryId) };
      data.posts.push(post);
      save(data);
      return { ...post, category: null };
    },

    update(id, { title, text, categoryId }) {
      const data = load();
      const index = data.posts.findIndex((p) => p.id === Number(id));
      if (index === -1) return null;
      data.posts[index] = { ...data.posts[index], title, text, categoryId: Number(categoryId) };
      save(data);
      return { ...data.posts[index], category: null };
    },

    delete(id) {
      const data = load();
      const index = data.posts.findIndex((p) => p.id === Number(id));
      if (index === -1) return false;
      data.posts.splice(index, 1);
      save(data);
      return true;
    },

    deleteAll() {
      const data = load();
      data.posts = [];
      save(data);
    },
  },
};

function withCategory(post, categories) {
  const category = categories.find((c) => c.id === post.categoryId) ?? null;
  return { ...post, category };
}

module.exports = db;
