"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useDiary } from "@/src/lib/diary-store";
import { MAX_AUDIO_FILE_BYTES } from "@/src/lib/supabase/storage";

const CARD_COORDS = [
  { slot: 1, left: 69, top: 122 },
  { slot: 2, left: 231, top: 168 },
  { slot: 3, left: 398, top: 222 },
  { slot: 4, left: 69, top: 398 },
  { slot: 5, left: 231, top: 444 },
  { slot: 6, left: 398, top: 496 },
] as const;

export function MyMusicWorldPage() {
  const {
    authStatus,
    currentPage,
    pages,
    requestGuestAuth,
    uploadChapterPhoto,
    clearChapterPhoto,
    uploadMusicTrack,
    clearMusicTrack,
  } = useDiary();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingSlot, setPlayingSlot] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progressBySlot, setProgressBySlot] = useState<Record<number, number>>(
    {}
  );
  const [repeatSlot, setRepeatSlot] = useState<number | null>(null);
  const [shuffleOn, setShuffleOn] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [openMenuSlot, setOpenMenuSlot] = useState<number | null>(null);
  const [volumeSlot, setVolumeSlot] = useState<number | null>(null);
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);
  const [slotError, setSlotError] = useState<{
    slot: number;
    message: string;
  } | null>(null);

  const imageInputRefs = useRef<Record<number, HTMLInputElement | null>>({});
  const audioInputRefs = useRef<Record<number, HTMLInputElement | null>>({});

  const ensureAuth = useCallback(() => {
    if (authStatus !== "authenticated") {
      requestGuestAuth(currentPage);
      return false;
    }
    return true;
  }, [authStatus, currentPage, requestGuestAuth]);

  const stopAndReleaseAudio = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    setIsPlaying(false);
    setPlayingSlot(null);
  }, []);

  // Stop playback whenever user navigates away from My Music World
  useEffect(() => {
    return () => {
      stopAndReleaseAudio();
    };
  }, [stopAndReleaseAudio]);

  const getAvailableSlots = useCallback((): number[] => {
    return CARD_COORDS.map((c): number => c.slot).filter((slot) =>
      Boolean(pages.musicTracks[slot]?.url)
    );
  }, [pages.musicTracks]);

  const playSlot = useCallback(
    async (slot: number) => {
      const track = pages.musicTracks[slot];
      if (!track?.url) return;

      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const audio = audioRef.current;

      if (playingSlot === slot && audio.src === track.url) {
        if (audio.paused) {
          try {
            await audio.play();
            setIsPlaying(true);
            setSlotError(null);
          } catch {
            setSlotError({ slot, message: "Unable to play this MP3 file." });
          }
        } else {
          audio.pause();
          setIsPlaying(false);
        }
        return;
      }

      audio.pause();
      audio.src = track.url;
      audio.volume = isMuted ? 0 : volume;
      audio.loop = repeatSlot === slot;
      setPlayingSlot(slot);
      setSlotError(null);

      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
        setSlotError({ slot, message: "Unable to play this MP3 file." });
      }
    },
    [isMuted, pages.musicTracks, playingSlot, repeatSlot, volume]
  );

  const handleStepTrack = useCallback(
    (direction: "prev" | "next") => {
      const available = getAvailableSlots();
      if (available.length === 0) return;

      if (shuffleOn && available.length > 1) {
        const candidates = available.filter((s) => s !== playingSlot);
        const randomSlot =
          candidates[Math.floor(Math.random() * candidates.length)] ??
          available[0];
        void playSlot(randomSlot);
        return;
      }

      const currentIdx = playingSlot ? available.indexOf(playingSlot) : -1;
      let nextIdx = 0;
      if (currentIdx === -1) {
        nextIdx = direction === "next" ? 0 : available.length - 1;
      } else if (direction === "next") {
        nextIdx = (currentIdx + 1) % available.length;
      } else {
        nextIdx = (currentIdx - 1 + available.length) % available.length;
      }
      void playSlot(available[nextIdx]);
    },
    [getAvailableSlots, playSlot, playingSlot, shuffleOn]
  );

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
    audio.loop = playingSlot !== null && repeatSlot === playingSlot;
  }, [isMuted, playingSlot, repeatSlot, volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => {
      if (playingSlot === null || !audio.duration || isNaN(audio.duration)) {
        return;
      }
      const pct = Math.min(100, Math.max(0, (audio.currentTime / audio.duration) * 100));
      setProgressBySlot((prev) => ({ ...prev, [playingSlot]: pct }));
    };

    const onEnded = () => {
      if (playingSlot !== null && repeatSlot === playingSlot) {
        return;
      }
      const available = getAvailableSlots();
      if (available.length > 1) {
        handleStepTrack("next");
      } else {
        setIsPlaying(false);
      }
    };

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("ended", onEnded);
    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("ended", onEnded);
    };
  }, [getAvailableSlots, handleStepTrack, playingSlot, repeatSlot]);

  const handleImageUpload = async (slot: number, file: File) => {
    if (!ensureAuth()) return;
    setSlotError(null);
    setUploadingSlot(slot);
    try {
      const res = await uploadChapterPhoto(
        "little_universe",
        `music_photo_0${slot}`,
        file
      );
      if (!res.ok && res.error) {
        setSlotError({ slot, message: res.error });
      }
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleAudioUpload = async (slot: number, file: File) => {
    if (!ensureAuth()) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".mp3") && file.type !== "audio/mpeg" && file.type !== "audio/mp3") {
      setSlotError({ slot, message: "Only MP3 files (.mp3) are allowed." });
      return;
    }
    if (file.size > MAX_AUDIO_FILE_BYTES) {
      setSlotError({ slot, message: "MP3 must be 20 MB or smaller." });
      return;
    }

    setSlotError(null);
    setUploadingSlot(slot);
    setOpenMenuSlot(null);
    try {
      const res = await uploadMusicTrack(slot, file);
      if (!res.ok && res.error) {
        setSlotError({ slot, message: res.error });
      }
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleSeek = (slot: number, pct: number) => {
    const audio = audioRef.current;
    if (!audio || playingSlot !== slot || !audio.duration || isNaN(audio.duration)) {
      return;
    }
    audio.currentTime = (pct / 100) * audio.duration;
    setProgressBySlot((prev) => ({ ...prev, [slot]: pct }));
  };

  return (
    <div
      className="relative h-full min-h-[780px] bg-[#24345E] overflow-hidden"
      onClick={() => {
        setOpenMenuSlot(null);
        setVolumeSlot(null);
      }}
    >
      {/* Top-left torn newspaper, vinyl record & electric guitar */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/little-universe/music-world/decoration_1.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute top-0 left-0 w-[148px] h-auto object-contain z-10"
      />

      {/* Top-right music staff & notes */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/little-universe/music-world/decoration_2.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute top-2 right-0 w-[178px] h-auto object-contain z-10"
      />

      {/* Bottom-left shooting star */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/little-universe/music-world/decoration_3.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute bottom-1 left-8 w-[112px] h-auto object-contain z-10"
      />

      {/* Bottom-right torn vintage newspaper */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/little-universe/music-world/decoration_4.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute bottom-0 right-0 w-[420px] h-auto object-contain z-10"
      />

      {/* Original heading.png (228 x 37) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/little-universe/music-world/heading.png"
        alt="My Music World"
        style={{ left: "205px", top: "26px", width: "228px", height: "37px" }}
        className="pointer-events-none select-none absolute object-contain z-20"
      />

      {/* Six staggered 140 x 188 music cards */}
      {CARD_COORDS.map(({ slot, left, top }) => {
        const photoUrl =
          pages.chapterPhotos[`little_universe:music_photo_0${slot}`]?.url ??
          null;
        const track = pages.musicTracks[slot];
        const isThisPlaying = playingSlot === slot && isPlaying;
        const progress = progressBySlot[slot] ?? 0;
        const isUploading = uploadingSlot === slot;

        return (
          <div
            key={`music-card-${slot}`}
            style={{
              left: `${left}px`,
              top: `${top}px`,
              width: "140px",
              height: "188px",
            }}
            className="absolute z-20 select-none"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Original music_card.png (140 x 188) */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/little-universe/music-world/music_card.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none w-full h-full object-contain"
            />

            {/* Hidden file inputs */}
            <input
              ref={(el) => {
                imageInputRefs.current[slot] = el;
              }}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) void handleImageUpload(slot, f);
              }}
            />
            <input
              ref={(el) => {
                audioInputRefs.current[slot] = el;
              }}
              type="file"
              accept=".mp3,audio/mpeg,audio/mp3"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) void handleAudioUpload(slot, f);
              }}
            />

            {/* Cover Image Window */}
            <div className="group/cover absolute top-[11px] left-[11px] w-[118px] h-[98px] rounded-[6px] overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  if (!ensureAuth()) return;
                  imageInputRefs.current[slot]?.click();
                }}
                aria-label={`Upload cover image for song ${slot}`}
                title={photoUrl ? "Click to replace cover image" : "Click to upload cover image"}
                className={`w-full h-full flex items-center justify-center cursor-pointer transition-colors ${
                  photoUrl
                    ? "bg-transparent"
                    : "bg-[#24345E] hover:bg-[#2C3F70]"
                }`}
              >
                {photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photoUrl}
                    alt={`Song cover ${slot}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="no-print text-[10px] font-medium text-white/0 group-hover/cover:text-white/85 transition-colors">
                    + Cover
                  </span>
                )}
              </button>
              {photoUrl && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!ensureAuth()) return;
                    void clearChapterPhoto(
                      "little_universe",
                      `music_photo_0${slot}`
                    );
                  }}
                  aria-label={`Remove cover image ${slot}`}
                  className="no-print absolute top-1 right-1 z-30 w-5 h-5 rounded-full bg-black/70 text-white text-[12px] flex items-center justify-center opacity-0 group-hover/cover:opacity-100 transition-opacity cursor-pointer"
                >
                  ×
                </button>
              )}
            </div>

            {/* Top control row: Menu (left), Volume & Settings (right) */}
            <button
              type="button"
              onClick={() => {
                setVolumeSlot(null);
                setOpenMenuSlot((prev) => (prev === slot ? null : slot));
              }}
              aria-label={`Audio menu for slot ${slot}`}
              title={track ? `MP3: ${track.filename}` : "Upload MP3"}
              className="no-print absolute left-[8px] top-[116px] w-[22px] h-[18px] cursor-pointer"
            />
            <button
              type="button"
              onClick={() => {
                setOpenMenuSlot(null);
                setVolumeSlot((prev) => (prev === slot ? null : slot));
              }}
              aria-label={`Volume control for slot ${slot}`}
              title="Volume"
              className="no-print absolute right-[25px] top-[116px] w-[18px] h-[18px] cursor-pointer"
            />
            <button
              type="button"
              onClick={() => {
                setVolumeSlot(null);
                setOpenMenuSlot((prev) => (prev === slot ? null : slot));
              }}
              aria-label={`Audio settings for slot ${slot}`}
              title={track ? "Manage MP3" : "Upload MP3"}
              className="no-print absolute right-[8px] top-[116px] w-[17px] h-[18px] cursor-pointer"
            />

            {/* Seek / Progress Slider Overlay */}
            {track && (
              <div className="no-print absolute left-[11px] right-[11px] top-[141px] h-[3px] rounded-full bg-transparent pointer-events-none">
                <div
                  className="h-full rounded-full bg-[#1C2747] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            )}
            <input
              type="range"
              min={0}
              max={100}
              value={progress}
              onChange={(e) => handleSeek(slot, Number(e.target.value))}
              aria-label={`Seek song ${slot}`}
              className="no-print absolute left-[10px] right-[10px] top-[135px] h-[14px] opacity-0 cursor-pointer"
            />

            {/* Bottom 5 transport controls */}
            <button
              type="button"
              onClick={() =>
                setRepeatSlot((prev) => (prev === slot ? null : slot))
              }
              aria-label={`Repeat slot ${slot}`}
              title={repeatSlot === slot ? "Repeat On" : "Repeat Off"}
              className={`no-print absolute left-[12px] top-[154px] w-[22px] h-[24px] rounded-full cursor-pointer ${
                repeatSlot === slot ? "ring-2 ring-[#E1A336]" : ""
              }`}
            />
            <button
              type="button"
              onClick={() => handleStepTrack("prev")}
              aria-label={`Previous track from slot ${slot}`}
              title="Previous track"
              className="no-print absolute left-[35px] top-[154px] w-[22px] h-[24px] cursor-pointer"
            />
            <button
              type="button"
              onClick={() => {
                if (!track) {
                  if (!ensureAuth()) return;
                  audioInputRefs.current[slot]?.click();
                  return;
                }
                void playSlot(slot);
              }}
              aria-label={
                isThisPlaying
                  ? `Pause song ${slot}`
                  : track
                    ? `Play song ${slot}`
                    : `Upload MP3 for slot ${slot}`
              }
              title={
                isThisPlaying
                  ? "Pause"
                  : track
                    ? `Play ${track.filename}`
                    : "Click to upload MP3"
              }
              className="no-print absolute left-[57px] top-[151px] w-[26px] h-[27px] rounded-full flex items-center justify-center cursor-pointer"
            >
              {isThisPlaying && (
                <span className="w-[24px] h-[24px] rounded-full bg-[#1F2944] text-white text-[10px] font-bold flex items-center justify-center">
                  ❚❚
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleStepTrack("next")}
              aria-label={`Next track from slot ${slot}`}
              title="Next track"
              className="no-print absolute left-[86px] top-[154px] w-[22px] h-[24px] cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setShuffleOn((prev) => !prev)}
              aria-label={`Toggle shuffle from slot ${slot}`}
              title={shuffleOn ? "Shuffle On" : "Shuffle Off"}
              className={`no-print absolute left-[109px] top-[154px] w-[20px] h-[24px] rounded-full cursor-pointer ${
                shuffleOn ? "ring-2 ring-[#E1A336]" : ""
              }`}
            />

            {/* Uploading spinner / status */}
            {isUploading && (
              <div className="no-print absolute inset-0 rounded-[12px] bg-black/55 flex items-center justify-center text-[11px] font-semibold text-white z-30">
                Uploading...
              </div>
            )}

            {/* Track Menu / Settings Popover */}
            {openMenuSlot === slot && (
              <div className="no-print absolute left-0 right-0 bottom-[58px] z-40 rounded-xl bg-[#FDF5E2] border border-[#682412] p-2.5 shadow-xl text-[11px] text-[#25231F]">
                <p className="font-semibold text-[#682412] truncate mb-1.5">
                  {track ? track.filename : "No MP3 uploaded"}
                </p>
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (!ensureAuth()) return;
                      audioInputRefs.current[slot]?.click();
                    }}
                    className="w-full rounded-md bg-[#682412] text-white py-1 px-2 text-center font-medium hover:bg-[#7F2E18] cursor-pointer"
                  >
                    {track ? "Replace MP3" : "Upload MP3"}
                  </button>
                  {track && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!ensureAuth()) return;
                        if (playingSlot === slot) stopAndReleaseAudio();
                        setOpenMenuSlot(null);
                        void clearMusicTrack(slot);
                      }}
                      className="w-full rounded-md border border-[#B42318]/40 text-[#B42318] py-1 px-2 text-center font-medium hover:bg-[#FBE9E7] cursor-pointer"
                    >
                      Remove MP3
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Volume Popover */}
            {volumeSlot === slot && (
              <div className="no-print absolute right-0 bottom-[58px] z-40 w-[132px] rounded-xl bg-[#FDF5E2] border border-[#682412] p-2.5 shadow-xl text-[11px] text-[#25231F]">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-[#682412]">Volume</span>
                  <button
                    type="button"
                    onClick={() => setIsMuted((m) => !m)}
                    className="text-[10px] underline text-[#682412] cursor-pointer"
                  >
                    {isMuted ? "Unmute" : "Mute"}
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => {
                    setIsMuted(false);
                    setVolume(Number(e.target.value));
                  }}
                  aria-label="Playback volume"
                  className="w-full accent-[#682412] cursor-pointer"
                />
              </div>
            )}

            {/* Error banner */}
            {slotError?.slot === slot && (
              <div className="no-print absolute left-0 right-0 -bottom-7 z-40 rounded bg-[#FBE9E7] border border-[#B42318] px-1.5 py-0.5 text-[9.5px] font-medium text-[#B42318] text-center truncate">
                {slotError.message}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
