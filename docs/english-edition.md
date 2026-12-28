# English articles

Import a single JSON file from the Czech text tab or use the authenticated editorial draft API. POST /api/admin/news/drafts creates a draft. PUT /api/admin/news/drafts?id=ARTICLE_ID updates an existing draft. Neither operation publishes content.

```json
{
  "cs": {
    "title": "Jak vznikal film",
    "summary": "Rozhovor s režisérem.",
    "tags": ["film", "rozhovor", "režie", "natáčení", "kino"],
    "blocks": [{"kind":"text","text":"Český text."}]
  },
  "en": {
    "title":"Behind the film",
    "slug":"behind-the-film",
    "summary":"An interview with the director.",
    "seoTitle":"Behind the film | Director interview",
    "description":"What happened on set.",
    "blocks":[{"kind":"text","text":"English text."}]
  }
}
```

Each language accepts body or blocks. Set the shared coverImage and movieId in cs. Reference the same image URL or local filename in both editions. For API uploads use hosted URLs. Provide translated captions and headings. Do not send credentials inside the file.

In the editor choose English to preview, edit or copy Czech blocks. On an existing post an administrator can save the English draft separately. The authenticated administrator endpoint PUT /api/admin/news/english?id=ARTICLE_ID accepts the en object directly for this operation. To release it, explicitly check Publish English and publish or update the Czech article. A draft never replaces live English text. Keep the published slug stable. Scheduling is shared.
