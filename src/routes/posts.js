const express = require('express');
const db = require('../db');

const router = express.Router();

router.get('/generateSampleData', (req, res) => {
  const samples = [
    {
      title: 'Getting Started with Node.js',
      text: "<p>Node.js is a JavaScript runtime built on Chrome's V8 engine.</p>",
      categoryId: 2,
    },
    {
      title: 'Welcome to the Blog',
      text: '<p>This is our first general post. Stay tuned for more content!</p>',
      categoryId: 1,
    },
    {
      title: '10 Random Facts',
      text: "<p>Here are some random facts you probably didn't know.</p>",
      categoryId: 3,
    },
  ];
  for (const post of samples) db.posts.create(post);
  res.status(200).end();
});

router.get('/', (req, res) => {
  res.json(db.posts.all(req.query.categoryId));
});

router.get('/:id', (req, res) => {
  const post = db.posts.find(req.params.id);
  if (!post) return res.sendStatus(404);
  res.json(post);
});

router.post('/', (req, res) => {
  const { title, text, categoryId } = req.body ?? {};
  if (!title || !text || !categoryId) return res.sendStatus(400);

  const categories = db.categories.all();
  if (!categories.find((c) => c.id === Number(categoryId))) return res.sendStatus(400);

  res.json(db.posts.create({ title, text, categoryId }));
});

router.put('/', (req, res) => {
  const { id, title, text, categoryId } = req.body ?? {};
  if (!id || !title || !text || !categoryId) return res.sendStatus(400);

  const categories = db.categories.all();
  if (!categories.find((c) => c.id === Number(categoryId))) return res.sendStatus(400);

  const post = db.posts.update(id, { title, text, categoryId });
  if (!post) return res.sendStatus(404);
  res.json(post);
});

router.delete('/:id', (req, res) => {
  if (!db.posts.delete(req.params.id)) return res.sendStatus(404);
  res.status(200).end();
});

router.delete('/', (req, res) => {
  db.posts.deleteAll();
  res.status(200).end();
});

module.exports = router;
