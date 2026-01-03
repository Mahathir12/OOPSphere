# Firebase chat rooms

In Firebase mode, chat rooms live in:
- `chatRooms/{roomId}` documents
- `chatRooms/{roomId}/messages/{msgId}` subcollection

## Creating rooms (recommended)
Use Firebase Console or Admin tooling to create rooms.

Example document:
```
chatRooms/batch_23
{
  "title": "Batch 23",
  "desc": "General batch chat",
  "createdAt": <serverTimestamp>
}
```

## Why the UI doesn't create rooms yet
Room creation is an **admin-only write** and usually done via Admin SDK (server).
For a pure GitHub Pages frontend, you can still create rooms manually in Firebase Console.
