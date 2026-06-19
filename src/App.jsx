import { useEffect, useState, useRef } from "react";
import {
  FaHeart,
  FaRegHeart,
  FaBookmark,
  FaHome,
} from "react-icons/fa";

import "./App.css";

export default function App() {
  const [videos, setVideos] = useState([]);
  const [index, setIndex] = useState(0);

  const [page, setPage] = useState("home");
  const [randomMode, setRandomMode] = useState(false);

  const [showHeart, setShowHeart] = useState(false);
  const [muted, setMuted] = useState(true);
  const [loading, setLoading] = useState(true);

  const videoRef = useRef(null);

  const touchStartY = useRef(0);
  const lastTap = useRef(0);

  const [likes, setLikes] = useState(() => {
    const saved = localStorage.getItem("likes");
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    fetch("/links.txt")
      .then((r) => r.text())
      .then((text) => {
        const urls = text
          .split("\n")
          .map((x) => x.trim())
          .filter(Boolean);

        setVideos(urls);
      });
  }, []);

  useEffect(() => {
    localStorage.setItem("likes", JSON.stringify(likes));
  }, [likes]);

  const nextVideo = () => {
    if (randomMode) {
      setIndex(Math.floor(Math.random() * videos.length));
    } else {
      setIndex((i) => (i + 1) % videos.length);
    }
  };

  const previousVideo = () => {
    if (randomMode) {
      setIndex(Math.floor(Math.random() * videos.length));
    } else {
      setIndex((i) => (i === 0 ? videos.length - 1 : i - 1));
    }
  };

  const handleWheel = (e) => {
    if (e.deltaY > 0) nextVideo();
    else previousVideo();
  };

  const handleTouchStart = (e) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e) => {
    const delta =
      touchStartY.current - e.changedTouches[0].clientY;

    if (Math.abs(delta) > 50) {
      if (delta > 0) nextVideo();
      else previousVideo();
      return;
    }

    const now = Date.now();

    if (now - lastTap.current < 300) {
      if (!likes.includes(index)) {
        setLikes([...likes, index]);
      }

      setShowHeart(true);

      setTimeout(() => {
        setShowHeart(false);
      }, 800);
    }

    lastTap.current = now;
  };

  const currentVideo = videos[index];

  const nextIndex = randomMode
    ? Math.floor(Math.random() * videos.length)
    : (index + 1) % videos.length;

  const nextVideoUrl = videos[nextIndex];

  useEffect(() => {
    if (!nextVideoUrl) return;

    const preload = document.createElement("video");
    preload.src = nextVideoUrl;
    preload.preload = "auto";
  }, [nextVideoUrl]);

  const isLiked = likes.includes(index);

  const toggleLike = () => {
    if (isLiked) {
      setLikes(likes.filter((x) => x !== index));
    } else {
      setLikes([...likes, index]);
    }
  };

  if (!videos.length) {
    return <div className="loading">Chargement...</div>;
  }

  if (page === "favorites") {
    return (
      <div className="favoritesPage">
        <h1>❤️ Likes ({likes.length})</h1>

        <div className="favoritesGrid">
          {likes.map((videoIndex) => (
            <div
              key={videoIndex}
              className="favoriteCard"
              onClick={() => {
                setIndex(videoIndex);
                setPage("home");
              }}
            >
              Vidéo #{videoIndex + 1}
            </div>
          ))}
        </div>

        <div className="bottomNav">
          <FaHome onClick={() => setPage("home")} />
          <FaBookmark />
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
      {loading && (
        <div className="loadingVideo">
          Chargement...
        </div>
      )}

      <video
        key={currentVideo}
        ref={videoRef}
        src={currentVideo}
        className="video"
        autoPlay
        muted={muted}
        loop
        playsInline
        controls={false}
        preload="auto"
        onLoadStart={() => setLoading(true)}
        onCanPlay={() => {
          setLoading(false);
          videoRef.current?.play().catch(() => {});
        }}
      />

      {showHeart && (
        <div className="bigHeart">
          ❤️
        </div>
      )}

      <div className="counter">
        {index + 1}/{videos.length}
      </div>

      <div className="randomButton">
        <button onClick={() => setRandomMode(!randomMode)}>
          {randomMode ? "🎲 ON" : "🎲 OFF"}
        </button>
      </div>

      <div className="rightBar">
        <div
          className="iconBlock"
          onClick={toggleLike}
        >
          {isLiked ? <FaHeart /> : <FaRegHeart />}
        </div>

        <div
          className="iconBlock"
          onClick={() => setMuted(!muted)}
        >
          {muted ? "🔇" : "🔊"}
        </div>
      </div>

      <div className="navigationButtons">
        <button onClick={previousVideo}>◀</button>
        <button onClick={nextVideo}>▶</button>
      </div>

      <div className="bottomNav">
        <FaHome />
        <FaBookmark
          onClick={() => setPage("favorites")}
        />
      </div>
    </div>
  );
}