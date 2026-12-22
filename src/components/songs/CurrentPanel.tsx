import { useState, type DragEvent } from "react";
import type { Album, Section, Selection, Song } from "./types";

type CurrentPanelProps = {
  selected: Selection;
  albums: Album[];
  songs: Song[];
  onSongSelect: (songId: string) => void;
  onToggleSongFinished: (songId: string) => void;
  onAddSection: () => void;
  onEditAlbum: (album: Album) => void;
  onDeleteAlbum: (album: Album) => void;
  onEditSong: (song: Song) => void;
  onDeleteSong: (song: Song) => void;
  onEditSection: (sectionIndex: number, section: Section) => void;
  onDeleteSection: (sectionIndex: number, section: Section) => void;
  onReorderAlbumTracks: (albumId: string, songIds: string[]) => void;
  onReorderSections: (songId: string, fromIndex: number, toIndex: number) => void;
};

export default function CurrentPanel({
  selected,
  albums,
  songs,
  onSongSelect,
  onToggleSongFinished,
  onAddSection,
  onEditAlbum,
  onDeleteAlbum,
  onEditSong,
  onDeleteSong,
  onEditSection,
  onDeleteSection,
  onReorderAlbumTracks,
  onReorderSections,
}: CurrentPanelProps) {
  const [draggedTrackId, setDraggedTrackId] = useState<string | null>(null);
  const [trackDropTargetId, setTrackDropTargetId] = useState<string | null>(null);
  const [draggedSectionIndex, setDraggedSectionIndex] = useState<number | null>(null);
  const [sectionDropTargetIndex, setSectionDropTargetIndex] = useState<number | null>(null);

  function beginDrag(event: DragEvent<HTMLElement>, value: string | number) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(value));
  }

  if (!selected)
    return (
      <p className="muted">Select an album or song to see its information</p>
    );

  if (selected.type === "album") {
    const album = albums.find((a) => a.id === selected.id);
    if (!album) return null;
    const albumSongs = songs
      .map((song, index) => ({ song, index }))
      .filter(({ song }) => song.albumId === album.id)
      .sort(
        (a, b) =>
          (a.song.trackOrder ?? a.index) - (b.song.trackOrder ?? b.index),
      )
      .map(({ song }) => song);

    function dropTrack(targetId: string | null) {
      if (!draggedTrackId) return;
      const reordered = albumSongs.filter((song) => song.id !== draggedTrackId);
      const targetIndex = targetId
        ? reordered.findIndex((song) => song.id === targetId)
        : reordered.length;
      reordered.splice(targetIndex < 0 ? reordered.length : targetIndex, 0, {
        ...albumSongs.find((song) => song.id === draggedTrackId)!,
      });
      onReorderAlbumTracks(album!.id, reordered.map((song) => song.id));
      setDraggedTrackId(null);
      setTrackDropTargetId(null);
    }

    return (
      <div className="cur-view">
        <div className="crud">
          <button className="crud-btn" onClick={() => onEditAlbum(album)}>
            Edit
          </button>
          <button className="crud-btn" onClick={() => onDeleteAlbum(album)}>
            Delete
          </button>
        </div>
        <h2 className="view-title">{album.name}</h2>
        <div className="view-info">
          <p className="info">{album.releaseDate}</p>
        </div>
        <h3>Tracklist:</h3>
        <ul
          className="sortable-list"
          onDragOver={(event) => event.preventDefault()}
          onDrop={() => dropTrack(null)}
        >
          {albumSongs.map((s) => (
            <li
              key={s.id}
              draggable
              className={`sortable-track ${draggedTrackId === s.id ? "is-dragging" : ""} ${trackDropTargetId === s.id && draggedTrackId !== s.id ? "drop-before" : ""}`}
              onDragStart={(event) => {
                beginDrag(event, s.id);
                setDraggedTrackId(s.id);
              }}
              onDragOver={(event) => {
                event.preventDefault();
                if (draggedTrackId !== s.id) setTrackDropTargetId(s.id);
              }}
              onDrop={(event) => {
                event.preventDefault();
                event.stopPropagation();
                dropTrack(s.id);
              }}
              onDragEnd={() => {
                setDraggedTrackId(null);
                setTrackDropTargetId(null);
              }}
              onClick={() => onSongSelect(s.id)}
            >
              <span className="drag-handle" aria-hidden="true">⠿</span>
              {s.name}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const song = songs.find((s) => s.id === selected.id);
  if (!song) return null;

  function dropSection(targetIndex: number | null) {
    if (draggedSectionIndex === null) return;
    const finalIndex = targetIndex ?? song!.sections.length - 1;
    onReorderSections(song!.id, draggedSectionIndex, finalIndex);
    setDraggedSectionIndex(null);
    setSectionDropTargetIndex(null);
  }

  return (
    <div className="cur-view">
      <div className="crud">
        <button className="crud-btn" onClick={() => onEditSong(song)}>
          Edit
        </button>
        <button className="crud-btn" onClick={() => onDeleteSong(song)}>
          Delete
        </button>
      </div>
      <h2 className="view-title">{song.name}</h2>
      <div className="view-info">
        <p className="info">Key: {song.key}</p>
        <p className="info">{song.tempo} BPM</p>
        <button
          className={`info ${song.isFinished ? "finished" : "not-finished"}`}
          onClick={() => onToggleSongFinished(song.id)}
          aria-pressed={song.isFinished ?? false}
        >
          {song.isFinished ? "Finished" : "Not finished"}
        </button>
      </div>
      <div
        className="sections"
        onDragOver={(event) => event.preventDefault()}
        onDrop={() => dropSection(null)}
      >
        {song.sections.map((sec, index) => (
          <div
            className={`section sortable-section ${draggedSectionIndex === index ? "is-dragging" : ""} ${sectionDropTargetIndex === index && draggedSectionIndex !== index ? "drop-before" : ""}`}
            key={`${sec.order ?? "legacy"}-${index}`}
            draggable
            onDragStart={(event) => {
              if ((event.target as HTMLElement).closest("button")) {
                event.preventDefault();
                return;
              }
              beginDrag(event, index);
              setDraggedSectionIndex(index);
            }}
            onDragOver={(event) => {
              event.preventDefault();
              if (draggedSectionIndex !== index) setSectionDropTargetIndex(index);
            }}
            onDrop={(event) => {
              event.preventDefault();
              event.stopPropagation();
              dropSection(index);
            }}
            onDragEnd={() => {
              setDraggedSectionIndex(null);
              setSectionDropTargetIndex(null);
            }}
          >
            <span className="drag-handle section-drag-handle" aria-hidden="true">⠿</span>
            <div className="crud">
              <button
                className="crud-btn"
                onClick={() => onEditSection(index, sec)}
              >
                Edit
              </button>
              <button
                className="crud-btn"
                onClick={() => onDeleteSection(index, sec)}
              >
                Delete
              </button>
            </div>
            <p className="sec-name">{sec.name.toUpperCase()}</p>
            <p className="sec-content">{sec.content}</p>
          </div>
        ))}
        {song.sections.length === 0 ? (
          <>
            <h4>This song has no sections yet.</h4>
            <button className="add-sec" onClick={onAddSection}>
              Add a section
            </button>
          </>
        ) : (
          <button className="add-sec non-empty" onClick={onAddSection}>
            +
          </button>
        )}
      </div>
    </div>
  );
}
