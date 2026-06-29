import { useEffect, useMemo, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc
} from "firebase/firestore";
import {
  arrayUnion,
  arrayRemove
} from "firebase/firestore";
import { db } from "../firebase";
import { useAuthUser } from "../hooks/useAuthUser";

export default function DashboardPage() {
  const { user, loading } = useAuthUser();

  const [posts, setPosts] = useState([]);
  const [composer, setComposer] = useState("");
  const [busy, setBusy] = useState(false);

  const postsQuery = useMemo(
    () => query(collection(db, "posts"), orderBy("createdAt", "desc")),
    []
  );

  useEffect(() => {
    const unsub = onSnapshot(postsQuery, (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setPosts(items);
    });
    return () => unsub();
  }, [postsQuery]);

  async function ensureUserDoc() {
    if (!user) return;
    const ref = doc(db, "users", user.uid);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName: user.displayName || "",
        photoURL: user.photoURL || "",
        providerData: user.providerData?.map((p) => p.providerId) || [],
        createdAt: serverTimestamp()
      });
    }
  }

  useEffect(() => {
    if (!loading) ensureUserDoc();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, user]);

  async function createPost(e) {
    e.preventDefault();
    if (!user) return;
    const content = composer.trim();
    if (!content) return;

    setBusy(true);
    try {
      await addDoc(collection(db, "posts"), {
        authorId: user.uid,
        authorName: user.displayName || "",
        authorPhoto: user.photoURL || "",
        content,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        likeCount: 0
      });
      setComposer("");
    } finally {
      setBusy(false);
    }
  }

  async function updatePost(postId, nextContent) {
    if (!user) return;
    setBusy(true);
    try {
      const ref = doc(db, "posts", postId);
      await updateDoc(ref, {
        content: nextContent,
        updatedAt: serverTimestamp()
      });
    } finally {
      setBusy(false);
    }
  }

  async function deletePost(postId) {
    if (!user) return;
    setBusy(true);
    try {
      await deleteDoc(doc(db, "posts", postId));
    } finally {
      setBusy(false);
    }
  }

  async function toggleLike(postId) {
    if (!user) return;
    const likeRef = doc(db, "posts", postId, "likes", user.uid);
    const likeSnap = await getDoc(likeRef);

    if (likeSnap.exists()) {
      // Unlike
      await deleteDoc(likeRef);
      const postRef = doc(db, "posts", postId);
      await updateDoc(postRef, { likeCount: Math.max(0, (likeSnap.data()?.count || 1) - 1) });
    } else {
      // Like
      await setDoc(likeRef, { uid: user.uid, count: 1, createdAt: serverTimestamp() });
      const postRef = doc(db, "posts", postId);
      await updateDoc(postRef, { likeCount: (posts.find((p) => p.id === postId)?.likeCount || 0) + 1 });
    }
  }

  async function addComment(postId, text) {
    if (!user) return;
    const trimmed = text.trim();
    if (!trimmed) return;
    setBusy(true);
    try {
      await addDoc(collection(db, "posts", postId, "comments"), {
        authorId: user.uid,
        authorName: user.displayName || "",
        authorPhoto: user.photoURL || "",
        text: trimmed,
        createdAt: serverTimestamp()
      });
    } finally {
      setBusy(false);
    }
  }

  async function sharePost(postId) {
    if (!user) return;
    setBusy(true);
    try {
      await addDoc(collection(db, "posts", postId, "shares"), {
        sharedById: user.uid,
        sharedByName: user.displayName || "",
        sharedByPhoto: user.photoURL || "",
        createdAt: serverTimestamp()
      });
    } finally {
      setBusy(false);
    }
  }

  function canEdit(post) {
    return post?.authorId === user.uid;
  }

  if (loading) return <div style={{ padding: 16 }}>Loading...</div>;

  return (
    <div className="dashWrap">
      <header className="dashHeader">
        <div className="userChip">
          <img className="avatar" src={user.photoURL || ""} alt="avatar" />
          <div>
            <div className="userName">{user.displayName || "User"}</div>
            <div className="userSub">Dashboard</div>
          </div>
        </div>
      </header>

      <section className="composer">
        <form onSubmit={createPost} className="composerForm">
          <textarea
            value={composer}
            onChange={(e) => setComposer(e.target.value)}
            placeholder="What's on your mind?"
          />
          <button disabled={busy} type="submit">
            {busy ? "Please wait..." : "Create post"}
          </button>
        </form>
      </section>

      <section className="feed">
        {posts.length === 0 ? (
          <p>No posts yet.</p>
        ) : (
          posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUser={user}
              busy={busy}
              onDelete={() => deletePost(post.id)}
              onUpdate={(next) => updatePost(post.id, next)}
              onToggleLike={() => toggleLike(post.id)}
              onAddComment={(text) => addComment(post.id, text)}
              onShare={() => sharePost(post.id)}
              canEdit={canEdit(post)}
            />
          ))
        )}
      </section>
    </div>
  );
}

function PostCard({
  post,
  currentUser,
  busy,
  onDelete,
  onUpdate,
  onToggleLike,
  onAddComment,
  onShare,
  canEdit
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(post.content || "");
  const [commentText, setCommentText] = useState("");

  const [comments, setComments] = useState([]);
  useEffect(() => {
    const q = query(
      collection(db, "posts", post.id, "comments"),
      orderBy("createdAt", "asc")
    );

    const unsub = onSnapshot(q, (snap) => {
      setComments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [post.id]);

  return (
    <article className="postCard">
      <div className="postTop">
        <img className="avatar" src={post.authorPhoto || ""} alt="author" />
        <div>
          <div className="postAuthor">{post.authorName || "Unknown"}</div>
          <div className="postMeta">
            {(post.createdAt && typeof post.createdAt.toDate === "function")
              ? post.createdAt.toDate().toLocaleString()
              : ""}
          </div>
        </div>

        <div style={{ marginLeft: "auto" }}>
          {canEdit && !editing && (
            <button type="button" className="linkBtn" onClick={() => setEditing(true)}>
              Edit
            </button>
          )}
          {canEdit && editing && (
            <button type="button" className="linkBtn" onClick={() => { onUpdate(draft); setEditing(false); }}>
              Save
            </button>
          )}
          {canEdit && (
            <button type="button" className="linkBtn danger" onClick={onDelete} disabled={busy}>
              Delete
            </button>
          )}
        </div>
      </div>

      <div className="postBody">
        {editing ? (
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} />
        ) : (
          <p>{post.content}</p>
        )}
      </div>

      <div className="postActions">
        <button type="button" onClick={onToggleLike} disabled={busy}>
          Like ({post.likeCount || 0})
        </button>
        <button type="button" onClick={() => document.getElementById(`c_${post.id}`)?.focus()}>
          Comment ({comments.length})
        </button>
        <button type="button" onClick={onShare} disabled={busy}>
          Share
        </button>
      </div>

      <div className="commentBox">
        <div className="commentComposer">
          <input
            id={`c_${post.id}`}
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Write a comment..."
          />
          <button
            type="button"
            onClick={() => {
              onAddComment(commentText);
              setCommentText("");
            }}
            disabled={busy}
          >
            Send
          </button>
        </div>

        <div className="comments">
          {comments.map((c) => (
            <div key={c.id} className="comment">
              <img className="avatar small" src={c.authorPhoto || ""} alt="" />
              <div>
                <div className="commentAuthor">{c.authorName || "Unknown"}</div>
                <div className="commentText">{c.text}</div>
              </div>
            </div>
          ))}
          {comments.length === 0 && <p className="muted">No comments yet.</p>}
        </div>
      </div>
    </article>
  );
}

