const express = require('express');

const app = express();

app.use(express.json());

app.use('/posts', require('./src/routes/posts'));
app.use('/categories', require('./src/routes/categories'));

app.listen(5001, () => {
  console.log('Blog API running on http://localhost:5001');
});
