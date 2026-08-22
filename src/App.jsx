import { useEffect, useRef, useState } from "react";
import "./App.css";

const PLAYLIST_ID = "PLGJ7g16SnT0z34kR5RpcTvnZR7ZqW9Ilb";

const PLAYLIST_URL =
  "https://music.youtube.com/playlist?list=PLGJ7g16SnT0z34kR5RpcTvnZR7ZqW9Ilb";

function App() {
  const playerRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [playerReady, setPlayerReady] = useState(false);

  const [song, setSong] = useState({
    title: "Loading...",
    artist: "",
    thumbnail: "",
  });

  // Get information about the currently playing YouTube video
  const updateSongInfo = () => {
    if (!playerRef.current) return;

    const videoData = playerRef.current.getVideoData();

    if (!videoData || !videoData.video_id) return;

    const videoId = videoData.video_id;

    setSong({
      title: videoData.title || "Unknown song",
      artist: videoData.author || "",
      thumbnail: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
    });
  };

  useEffect(() => {
    const script = document.createElement("script");

    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;

    document.body.appendChild(script);

    window.onYouTubeIframeAPIReady = () => {
      playerRef.current = new window.YT.Player("youtube-player", {
        height: "200",
        width: "200",

        playerVars: {
          listType: "playlist",
          list: PLAYLIST_ID,
          playsinline: 1,
          controls: 0,
        },

        events: {
          onReady: (event) => {
            setPlayerReady(true);

            // Give YouTube a moment to load the first playlist item
            setTimeout(() => {
              updateSongInfo();
            }, 1000);
          },

          onStateChange: (event) => {
            if (event.data === window.YT.PlayerState.PLAYING) {
              setIsPlaying(true);
              updateSongInfo();
            }

            if (event.data === window.YT.PlayerState.PAUSED) {
              setIsPlaying(false);
              updateSongInfo();
            }

            if (event.data === window.YT.PlayerState.BUFFERING) {
              updateSongInfo();
            }

            if (event.data === window.YT.PlayerState.CUED) {
              updateSongInfo();
            }

            if (event.data === window.YT.PlayerState.ENDED) {
              setIsPlaying(false);
            }
          },

          onError: (event) => {
            console.error("YouTube player error:", event.data);
          },
        },
      });
    };

    return () => {
      if (playerRef.current) {
        playerRef.current.destroy();
      }

      const existingScript = document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]'
      );

      if (existingScript) {
        existingScript.remove();
      }

      delete window.onYouTubeIframeAPIReady;
    };
  }, []);

  const togglePlay = () => {
    if (!playerRef.current || !playerReady) return;

    if (isPlaying) {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
    }
  };

  const nextSong = () => {
    if (!playerRef.current || !playerReady) return;

    playerRef.current.nextVideo();

    setTimeout(() => {
      updateSongInfo();
    }, 500);
  };

  const previousSong = () => {
    if (!playerRef.current || !playerReady) return;

    playerRef.current.previousVideo();

    setTimeout(() => {
      updateSongInfo();
    }, 500);
  };

  return (
    <main className="experience">

      {/* Playlist button */}
      <div className="top-bar">
        <button
          className="playlist-button"
          onClick={() => window.open(PLAYLIST_URL, "_blank")}
        >
          Playlist <span>↗</span>
        </button>
      </div>

      {/* Hidden YouTube player */}
      <div id="youtube-player" className="youtube-player" />

      {/* Music player */}
      <div className="player">

        {/* Cover */}
        <div className="cover-wrapper">
          {song.thumbnail ? (
            <img
              src={song.thumbnail}
              alt=""
              className="cover-image"
            />
          ) : (
            <div className="cover-placeholder" />
          )}
        </div>

        {/* Song information */}
        <div className="song-info">

          <div className="song-title">
            {song.title}
          </div>

          {song.artist && (
            <div className="song-artist">
              {song.artist}
            </div>
          )}

        </div>

        {/* Controls */}
        <div className="controls">

          <button
            className="control-button"
            onClick={previousSong}
            aria-label="Previous song"
          >
            <span>‹</span>
          </button>

          <button
            className="play-button"
            onClick={togglePlay}
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? "Ⅱ" : "▶"}
          </button>

          <button
            className="control-button"
            onClick={nextSong}
            aria-label="Next song"
          >
            <span>›</span>
          </button>

        </div>

      </div>

    </main>
  );
}

export default App;