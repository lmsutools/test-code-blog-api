# Blog API

A REST API for managing blog posts and categories, built with Node.js and Express.

## Requirements

- Node.js v16+

## Setup

```bash
npm install
npm start
```

Server runs on `http://localhost:5001`.

## API Reference

### Categories

#### Get all categories
```
GET /categories
```

**Response**
```json
[
  { "id": 1, "name": "General" },
  { "id": 2, "name": "Technology" },
  { "id": 3, "name": "Random" }
]
```

---

### Posts

#### Get all posts
```
GET /posts
```

Returns all posts ordered newest first, each with a nested `category` object.

**Query Parameters**

| Param | Type | Description |
|---|---|---|
| `categoryId` | number | Filter posts by category |

**Response**
```json
[
  {
    "id": 2,
    "title": "Blog Post Title",
    "text": "<p>Post content</p>",
    "timeStamp": "2022-01-31T16:19:27.149989",
    "categoryId": 1,
    "category": { "id": 1, "name": "General" }
  }
]
```

---

#### Get a single post
```
GET /posts/:id
```

**Response** `200 OK` — post object
**Response** `404 Not Found` — post does not exist

---

#### Create a post
```
POST /posts
```

**Body**
```json
{
  "title": "New Blog Post",
  "text": "<p>Post content</p>",
  "categoryId": 1
}
```

**Response** `200 OK` — created post with auto-generated `timeStamp`
**Response** `400 Bad Request` — missing required field or invalid `categoryId`

---

#### Update a post
```
PUT /posts
```

The original creation timestamp is preserved regardless of what is sent in the request.

**Body**
```json
{
  "id": 1,
  "title": "Updated Title",
  "text": "<p>Updated content</p>",
  "categoryId": 2
}
```

**Response** `200 OK` — updated post
**Response** `400 Bad Request` — missing required field or invalid `categoryId`
**Response** `404 Not Found` — post does not exist

---

#### Delete a post
```
DELETE /posts/:id
```

**Response** `200 OK`
**Response** `404 Not Found` — post does not exist

---

#### Delete all posts
```
DELETE /posts
```

**Response** `200 OK`

---

#### Generate sample data
```
GET /posts/generateSampleData
```

Seeds the database with 3 sample posts across different categories. Useful for development and testing.

**Response** `200 OK`

---

## Development

### Format code
```bash
npm run format
```

### Run integration tests
```bash
powershell -ExecutionPolicy Bypass -File .\run-test.ps1
```

## Tech Stack

- **[Express](https://expressjs.com/)** — HTTP framework
- **[Prettier](https://prettier.io/)** — code formatting
- **JSON file store** — lightweight persistence via Node.js `fs`, no database setup required
