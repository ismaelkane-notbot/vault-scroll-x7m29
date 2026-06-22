import { useEffect, useMemo, useRef, useState } from "react";
import { FaHeart, FaRegHeart, FaBookmark, FaHome } from "react-icons/fa";

import "./App.css";

const LIKES_KEY = "likes";
const COLLECTIONS_KEY = "collections";

export default function App() {
  const [videos, setVideos] = useState([]);
  const [index, setIndex] = useState(0);
  const [page, setPage] = useState("home");
  const [randomMode, setRandomMode] = useState(false);
  const [showHeart, setShowHeart] = useState(false);
  const [muted, setMuted] = useState(true);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [speeding, setSpeeding] = useState(false);
  const [paused, setPaused] = useState(false);
  const [likes, setLikes] = useState(() => {
    if (typeof window === "undefined") return [];
    const saved = window.localStorage.getItem(LIKES_KEY);
    return saved ? JSON.parse(saved) : [];
  });
  const [collections, setCollections] = useState(() => {
  if (typeof window === "undefined") {
    return {
      Likes: [],
    };
  }

  const saved =
    window.localStorage.getItem(
      COLLECTIONS_KEY
    );

  return saved
    ? JSON.parse(saved)
    : {
        Likes: [],
      };
});

const [showCollectionMenu, setShowCollectionMenu] =
  useState(false);

const [activeCollection, setActiveCollection] =
  useState(null);

  const videoRef = useRef(null);

  const touchStartY = useRef(0);
  const lastTap = useRef(0);

  const holdTimeout = useRef(null);

  useEffect(() => {
    fetch("/links.txt")
      .then((response) => response.text())
      .then((text) => {
        const urls = text
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean);

        setVideos(urls);
        setLoading(true);
      })
      .catch(() => {
        setVideos([]);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(LIKES_KEY, JSON.stringify(likes));
  }, [likes]);
  useEffect(() => {
  window.localStorage.setItem(
    COLLECTIONS_KEY,
    JSON.stringify(collections)
  );
}, [collections]);

  const currentVideo = videos[index];
  const isLiked = likes.includes(index);

  const nextIndex = useMemo(() => {
    if (!videos.length) return 0;
    return randomMode
      ? Math.floor(Math.random() * videos.length)
      : (index + 1) % videos.length;
  }, [index, randomMode, videos.length]);

  const nextVideoUrl = videos[nextIndex];

  useEffect(() => {
    if (!nextVideoUrl) return;
    const preloadVideo = document.createElement("video");
    preloadVideo.src = nextVideoUrl;
    preloadVideo.preload = "metadata";
    preloadVideo.muted = true;
    preloadVideo.load();
  }, [nextVideoUrl]);

  const changeVideo = (forward) => {
    if (!videos.length) return;
    setLoading(true);
    setIndex((current) => {
      if (randomMode) {
        return Math.floor(Math.random() * videos.length);
      }
      if (forward) {
        return (current + 1) % videos.length;
      }
      return current === 0 ? videos.length - 1 : current - 1;
    });
    setProgress(0);
  };

  const nextVideo = () => changeVideo(true);
  const previousVideo = () => changeVideo(false);
  const createCollection = () => {
  const name = prompt(
    "Nom de la collection"
  );

  if (!name) return;

  if (collections[name]) {
    alert(
      "Cette collection existe déjà"
    );
    return;
  }

  setCollections({
    ...collections,
    [name]: [],
  });
};

  const toggleLike = () => {
    setLikes((currentLikes) =>
      currentLikes.includes(index)
        ? currentLikes.filter((value) => value !== index)
        : [...currentLikes, index]
    );
  };

  const togglePause = () => {
    if (!videoRef.current) return;

    if (videoRef.current.paused) {
      videoRef.current.play().catch(() => {});
      setPaused(false);
    } else {
      videoRef.current.pause();
      setPaused(true);
    }
  };

  const handleWheel = (event) => {
    if (event.deltaY > 0) {
      nextVideo();
    } else {
      previousVideo();
    }
  };

  const handleTouchStart = (event) => {
    touchStartY.current = event.touches?.[0]?.clientY ?? 0;

    holdTimeout.current = window.setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.playbackRate = 2;
      }
      setSpeeding(true);
    }, 500);
  };

  const handleTouchEnd = (event) => {
    clearTimeout(holdTimeout.current);

    if (videoRef.current) {
      videoRef.current.playbackRate = 1;
    }

    setSpeeding(false);

    const currentY = event.changedTouches?.[0]?.clientY ?? 0;
    const delta = touchStartY.current - currentY;

    if (Math.abs(delta) > 50) {
      if (delta > 0) {
        nextVideo();
      } else {
        previousVideo();
      }

      return;
    }

    const now = Date.now();

    if (now - lastTap.current < 300) {
      if (!likes.includes(index)) {
        setLikes((currentLikes) => [...currentLikes, index]);
      }

      setShowHeart(true);

      window.setTimeout(() => {
        setShowHeart(false);
      }, 800);

      lastTap.current = 0;

      return;
    }

    lastTap.current = now;

    window.setTimeout(() => {
      if (lastTap.current === now) {
        togglePause();
      }
    }, 300);
  };

  const updateProgress = () => {
    if (!videoRef.current || !videoRef.current.duration) return;
    const percent =
      (videoRef.current.currentTime / videoRef.current.duration) * 100;
    setProgress(Number.isFinite(percent) ? percent : 0);
  };

  const seekVideo = (event) => {
    if (!videoRef.current || !videoRef.current.duration) return;
    const value = Number(event.target.value);
    if (Number.isNaN(value)) return;
    videoRef.current.currentTime = (value / 100) * videoRef.current.duration;
    setProgress(value);
  };

  if (!videos.length) {
    return <div className="loading">Chargement...</div>;
  }

  if (page === "favorites") {
  return (
    <div className="favoritesPage">
      <div className="favoritesHeader">
        <button
          className="navButton"
          onClick={() => setPage("home")}
        >
          <FaHome />
        </button>

        <h1>Collections</h1>
      </div>

      <div className="favoritesGrid">
        <button
          className="favoriteCard"
          onClick={createCollection}
        >
          ➕ Ajouter une collection
        </button>

        {Object.keys(collections).map((name) => (
          <button
            key={name}
            className="favoriteCard"
          >
            {name}
            <br />
            (
            {collections[name]?.length || 0}
            )
          </button>
        ))}
      </div>
    </div>
  );
}
  return (
    <div
      className="container"
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {loading && <div className="loadingVideo">Chargement...</div>}

      <video
        key={currentVideo}
        ref={videoRef}
        src={currentVideo}
        className="video"
        autoPlay
        muted={muted}
        loop
        playsInline
        preload="metadata"
        onClick={togglePause}
        onTimeUpdate={updateProgress}
        onLoadStart={() => setLoading(true)}
        onCanPlay={() => {
          setLoading(false);
          videoRef.current?.play().catch(() => {});
        }}
      />

      <div className="progressContainer">
        <input
          type="range"
          min="0"
          max="100"
          value={progress}
          onChange={seekVideo}
          className="progressBar"
          aria-label="Barre de progression"
        />
      </div>

      {showHeart && <div className="bigHeart">❤️</div>}
{showHeart && (
  <div className="bigHeart">
    ❤️
  </div>
)}
{speeding && (
  <div className="speedIndicator">
    ⚡ x2
  </div>
)}
{paused && (
  <div className="videoPaused">
    ⏸
  </div>
)}
{showCollectionMenu && (
  <div className="collectionMenu">
    <button
      className="collectionItem"
      onClick={createCollection}
    >
      ➕ Ajouter une collection
    </button>

    <hr />

    {Object.keys(collections).map(
      (name) => (
        <button
          key={name}
          className="collectionItem"
          onClick={() => {
            setCollections({
              ...collections,
              [name]: [
                ...new Set([
                  ...collections[name],
                  index,
                ]),
              ],
            });

            setShowCollectionMenu(
              false
            );
          }}
        >
          {name}
        </button>
      )
    )}
  </div>
)}
      <div className="counter">
        {index + 1}/{videos.length}
      </div>

      <div className="randomButton">
        <button onClick={() => setRandomMode((prev) => !prev)}>
          {randomMode ? "🎲 ON" : "🎲 OFF"}
        </button>
      </div>

      <div className="rightBar">
        <button className="iconBlock" onClick={toggleLike} aria-label="Like">
          {isLiked ? <FaHeart /> : <FaRegHeart />}
        </button>
        <button
          className="iconBlock"
          onClick={() => setMuted((prev) => !prev)}
          aria-label={muted ? "Activer le son" : "Couper le son"}
        >
          {muted ? "🔇" : "🔊"}
        </button>
        <button
  className="iconBlock"
  onClick={() =>
    setShowCollectionMenu(
      !showCollectionMenu
    )
  }
>
    <FaBookmark />
</button>
      </div>

      <div className="bottomNav">
        <button className="navButton" onClick={() => setPage("home")} aria-label="Page d'accueil">
          <FaHome />
        </button>
        <button className="navButton" onClick={() => setPage("favorites")} aria-label="Favoris">
          <FaBookmark />
        </button>
      </div>
    </div>
  );
}
